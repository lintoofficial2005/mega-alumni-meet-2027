import Dexie from 'dexie';
import { PREREGISTERED_ALUMNI } from '../data/preregisteredAlumni';
import { getRandomGreeting } from '../utils/greetings';

export const alumniDb = new Dexie('MegaAlumniMeet2027DB');

alumniDb.version(1).stores({
  checkins: '++id, passCode, phone, name, course, category, checkedInAt'
});

export function normalizePhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length > 10 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length > 10) digits = digits.slice(-10);
  return digits;
}

export function maskPhone(phone) {
  const d = normalizePhone(phone);
  if (d.length < 6) return 'Number on file';
  return `${d.slice(0, 2)}${'*'.repeat(d.length - 4)}${d.slice(-2)}`;
}

// Supports both 7+ digit phone lookup AND 3+ character name fallback (for blank/typo numbers in Excel)
export function findPreRegistered(queryInput) {
  const raw = String(queryInput || '').trim();
  const digits = normalizePhone(raw);

  if (digits.length >= 7 && !/[a-zA-Z]/.test(raw)) {
    return PREREGISTERED_ALUMNI.filter(
      (a) => a.phone && (a.phone === digits || a.phone.endsWith(digits))
    );
  }

  const textQuery = raw.toLowerCase();
  if (textQuery.length >= 3) {
    return PREREGISTERED_ALUMNI
      .filter((a) => (a.name || '').toLowerCase().includes(textQuery))
      .slice(0, 8);
  }

  return [];
}

export async function findExistingCheckin({ phone = '', passCode = '' }) {
  const norm = normalizePhone(phone);
  if (norm.length >= 7) {
    const byPhone = await alumniDb.checkins.where('phone').equals(norm).first();
    if (byPhone) return byPhone;
  }
  if (passCode) {
    const byPass = await alumniDb.checkins.where('passCode').equals(passCode).first();
    if (byPass) return byPass;
  }
  return null;
}

export async function saveAlumniCheckin(payload) {
  const phone = normalizePhone(payload.phone);
  const existing = await findExistingCheckin({ phone, passCode: payload.passCode });

  const greeting =
    payload.greeting || getRandomGreeting(payload.category || 'Gold', payload.name + phone);

  const record = {
    passCode: payload.passCode || existing?.passCode || `IMS-${payload.category === 'Platinum' ? 'PLT' : 'GLD'}-${Math.floor(100 + Math.random() * 900)}`,
    name: String(payload.name || '').trim(),
    phone,
    email: String(payload.email || '').trim(),
    course: String(payload.course || 'BBA').trim(),
    batchYear: String(payload.batchYear || '').trim(),
    companyRole: String(payload.companyRole || '').trim(),
    city: String(payload.city || '').trim(),
    category: payload.category === 'Platinum' ? 'Platinum' : 'Gold',
    attending: payload.attending || 'Yes',
    bringingSpouse: Boolean(payload.bringingSpouse),
    spouseName: payload.bringingSpouse ? String(payload.spouseName || '').trim() : '',
    greeting,
    isPreRegistered: Boolean(payload.isPreRegistered),
    checkedInAt: existing?.checkedInAt || new Date().toISOString()
  };

  if (existing) {
    await alumniDb.checkins.update(existing.id, record);
    return { ...record, id: existing.id };
  }

  const id = await alumniDb.checkins.add(record);
  return { ...record, id };
}

export async function getAllCheckins() {
  return alumniDb.checkins.orderBy('checkedInAt').reverse().toArray();
}

export async function deleteCheckin(id) {
  return alumniDb.checkins.delete(id);
}

export async function clearAllCheckins() {
  return alumniDb.checkins.clear();
}

// Privacy-safe projection for Batchmates Wall (zero phone, email, or spouse contact info)
export async function getPublicBatchmates() {
  const all = await getAllCheckins();
  return all.map((r) => ({
    id: r.id,
    passCode: r.passCode,
    name: r.name,
    course: r.course,
    batchYear: r.batchYear,
    companyRole: r.companyRole,
    category: r.category,
    checkedInAt: r.checkedInAt
  }));
}
