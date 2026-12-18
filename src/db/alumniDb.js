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

export function findPreRegisteredByPhone(phoneInput) {
  const target = normalizePhone(phoneInput);
  if (target.length < 7) return [];
  return PREREGISTERED_ALUMNI.filter(
    (a) => a.phone && (a.phone === target || a.phone.endsWith(target))
  );
}

export async function saveAlumniCheckin(payload) {
  const phone = normalizePhone(payload.phone);
  const existing = phone
    ? await alumniDb.checkins.where('phone').equals(phone).first()
    : null;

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
