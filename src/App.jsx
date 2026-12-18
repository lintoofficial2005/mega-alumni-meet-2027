import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowRight, Check, Crown, Award, Lock, Users, QrCode, X, Printer, EyeOff, Eye } from 'lucide-react';
import {
  findPreRegistered,
  findExistingCheckin,
  saveAlumniCheckin,
  getPublicBatchmates,
  normalizePhone,
  maskPhone
} from './db/alumniDb';
import { getRandomGreeting } from './utils/greetings';
import AlumniPassCard from './components/AlumniPassCard';
import AlumniAdminDashboard from './components/AlumniAdminDashboard';
import BatchmatesWall from './components/BatchmatesWall';

const TARGET_DATE = new Date('2027-01-10T11:00:00+05:30').getTime();
const COURSES = ['BBA', 'MIB', 'BCA', 'B.Sc (BT/MB)', 'M.Sc (BT)', 'BAJMC'];

function inferTierFromBatchYear(batchYear) {
  const yr = parseInt(String(batchYear || '').trim(), 10);
  if (!Number.isNaN(yr) && yr > 1989 && yr <= 2015) return 'Platinum';
  return 'Gold';
}

export default function App() {
  const [isBooting, setIsBooting] = useState(true);
  const [route, setRoute] = useState(() => {
    if (window.location.hash === '#admin') return 'admin';
    if (window.location.hash === '#batchmates') return 'batchmates';
    return 'portal';
  });

  const [countdown, setCountdown] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });

  useEffect(() => {
    const timer = setTimeout(() => setIsBooting(false), 1150);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, TARGET_DATE - Date.now());
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        mins: Math.floor((diff / (1000 * 60)) % 60),
        secs: Math.floor((diff / 1000) % 60)
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#admin') setRoute('admin');
      else if (window.location.hash === '#batchmates') setRoute('batchmates');
      else setRoute('portal');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const [mode, setMode] = useState('prereg'); // 'prereg' | 'walkin'
  const [lookupQuery, setLookupQuery] = useState('');
  const [matches, setMatches] = useState([]);
  const [existingPassMatch, setExistingPassMatch] = useState(null);
  const [selectedAlum, setSelectedAlum] = useState(null);
  const [batchmatesPreview, setBatchmatesPreview] = useState([]);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('BBA');
  const [passCode, setPassCode] = useState('');
  const [batchYear, setBatchYear] = useState('');
  const [companyRole, setCompanyRole] = useState('');
  const [bringingSpouse, setBringingSpouse] = useState(false);
  const [spouseName, setSpouseName] = useState('');

  const [confirmedPass, setConfirmedPass] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);
  const [showInlineGuide, setShowInlineGuide] = useState(true);

  // Auto-determined tier: Pre-reg uses dataset tier; Walk-in uses Batch Year (<= 2015 -> Platinum, >= 2016 -> Gold)
  const resolvedCategory = selectedAlum ? selectedAlum.category : inferTierFromBatchYear(batchYear);

  if (isBooting) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center px-6 relative overflow-hidden">
        <div className="w-72 h-72 rounded-full bg-[#1D4ED8]/20 blur-3xl absolute pointer-events-none" />
        <div className="relative flex flex-col items-center space-y-6">
          <img
            src="/logos/ims-ucc.png"
            alt="IMS Ghaziabad"
            className="h-24 sm:h-28 w-auto object-contain drop-shadow-2xl"
          />
          <div className="text-center space-y-1">
            <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#3B82F6]">
              Alumni Relations Cell
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-normal text-white">
              Mega Alumni Meet <span className="text-[#D4AF37]">2027</span>
            </h2>
          </div>
          <div className="w-48 h-0.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#1D4ED8] via-[#D4AF37] to-[#F3E5AB] animate-load-bar" />
          </div>
        </div>
      </div>
    );
  }

  if (route === 'admin') {
    return (
      <AlumniAdminDashboard
        onBack={() => {
          window.location.hash = '';
          setRoute('portal');
        }}
      />
    );
  }

  if (route === 'batchmates') {
    return (
      <BatchmatesWall
        highlightCourse={confirmedPass?.course || ''}
        highlightBatch={confirmedPass?.batchYear || ''}
        onBack={() => {
          window.location.hash = '';
          setRoute('portal');
        }}
      />
    );
  }

  const handleLookupChange = async (val) => {
    setLookupQuery(val);
    setSelectedAlum(null);
    setErrorMsg('');
    setMatches(findPreRegistered(val));
    const digits = normalizePhone(val);
    if (digits.length >= 10) {
      const existing = await findExistingCheckin({ phone: digits });
      setExistingPassMatch(existing);
    } else {
      setExistingPassMatch(null);
    }
  };

  const handleSelectMatch = async (alum) => {
    const existing = await findExistingCheckin({ phone: alum.phone, passCode: alum.passCode });
    if (existing) {
      setConfirmedPass(existing);
      getPublicBatchmates().then((all) => {
        setBatchmatesPreview(all.filter((b) => b.passCode !== existing.passCode).slice(0, 4));
      });
      return;
    }
    setSelectedAlum(alum);
    setName(alum.name);
    setPhone(alum.phone || '');
    setEmail(alum.email || '');
    setCourse(alum.course || 'BBA');
    setPassCode(alum.passCode);
    setErrorMsg('');
  };

  const handleConfirmCheckin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (normalizePhone(phone).length < 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!selectedAlum && !batchYear.trim()) {
      setErrorMsg('Please enter your Batch / Passing Year.');
      return;
    }

    const saved = await saveAlumniCheckin({
      passCode,
      name,
      phone,
      email,
      course,
      batchYear,
      companyRole,
      category: resolvedCategory,
      bringingSpouse,
      spouseName,
      isPreRegistered: mode === 'prereg' && Boolean(selectedAlum),
      greeting: getRandomGreeting(resolvedCategory, `${name}-${Date.now()}`)
    });

    setConfirmedPass(saved);
    getPublicBatchmates().then((all) => {
      const others = all.filter((b) => b.passCode !== saved.passCode);
      const sameCourse = others.filter((b) => b.course === saved.course);
      setBatchmatesPreview((sameCourse.length > 0 ? sameCourse : others).slice(0, 4));
    });

    // Tactile mobile haptic double-tap confirmation
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([18, 45, 30]);
    }
  };

  const resetForm = () => {
    setConfirmedPass(null);
    setLookupQuery('');
    setMatches([]);
    setExistingPassMatch(null);
    setSelectedAlum(null);
    setName('');
    setPhone('');
    setEmail('');
    setBatchYear('');
    setCompanyRole('');
    setBringingSpouse(false);
    setSpouseName('');
    setErrorMsg('');
  };

  const shuffleGreeting = () => {
    if (!confirmedPass) return;
    setConfirmedPass((prev) => ({
      ...prev,
      greeting: getRandomGreeting(prev.category)
    }));
  };

  return (
    <div className="min-h-screen bg-black text-slate-100 flex flex-col">
      {/* Hi-Res Institutional Masthead directly on OLED Black */}
      <header className="bg-black pt-5 pb-2">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex flex-wrap items-center justify-center sm:justify-between gap-4 sm:gap-3">
            <div className="flex items-center gap-4 order-2 sm:order-1">
              <img src="/logos/years-36.png" alt="36 Years of Academic Excellence" className="h-10 sm:h-12 w-auto object-contain" />
              <img src="/logos/aicte.png" alt="AICTE" className="h-10 sm:h-12 w-auto object-contain" />
              <img src="/logos/qs-igauge.png" alt="QS I-GAUGE" className="h-6 sm:h-7 w-auto object-contain" />
            </div>

            <div className="w-full sm:w-auto flex justify-center order-1 sm:order-2">
              <img src="/logos/ims-ucc.png" alt="IMS Ghaziabad University Courses Campus" className="h-16 sm:h-20 w-auto object-contain" />
            </div>

            <div className="flex items-center gap-4 order-3">
              <img src="/logos/iic.png" alt="Institution's Innovation Council" className="h-9 sm:h-11 w-auto object-contain" />
              <img src="/logos/naac-a.png" alt="NAAC Grade A" className="h-10 sm:h-12 w-auto object-contain" />
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 pt-4 pb-16 space-y-8">
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex justify-end items-center gap-4">
            <button
              type="button"
              onClick={() => setShowInlineGuide((v) => !v)}
              className="text-[11px] font-medium text-slate-500 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
            >
              {showInlineGuide ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              <span>{showInlineGuide ? 'Hide Guide' : 'Show Guide'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="text-[11px] font-semibold text-slate-500 hover:text-[#3B82F6] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <QrCode className="w-3 h-3" />
              <span>QR Standee</span>
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.hash = '#admin';
                setRoute('admin');
              }}
              className="text-[11px] font-semibold text-slate-500 hover:text-[#D4AF37] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Lock className="w-3 h-3" />
              <span>Host Desk</span>
            </button>
          </div>

          {showInlineGuide && (
            <div className="pointer-events-none flex flex-wrap justify-end gap-3 text-[10px] text-slate-400">
              <span className="text-[#3B82F6]">↑ Printable Gate QR</span>
              <span className="text-[#D4AF37]">↑ PIN: 2027 · Scanner, Delete &amp; Excel</span>
            </div>
          )}
        </div>

        {/* Editorial Title + Live Countdown */}
        <section className="text-center space-y-4 -mt-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#3B82F6]">
            IMS Ghaziabad · Alumni Relations Cell
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-normal text-white tracking-tight">
            Mega Alumni Meet <span className="text-[#D4AF37]">2027</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-normal">
            Sunday, 10th Jan 2027 &nbsp;·&nbsp; 11:00 AM Onwards (Followed by Lunch) &nbsp;·&nbsp; NH-9, Ghaziabad
          </p>

          {/* Compact Live Countdown (Days / Hrs / Mins / Secs) */}
          <div className="inline-flex items-center gap-3 sm:gap-5 px-5 py-3 rounded-2xl bg-[#09090D] mt-1">
            {[
              { label: 'Days', val: countdown.days },
              { label: 'Hrs', val: countdown.hours },
              { label: 'Mins', val: countdown.mins },
              { label: 'Secs', val: countdown.secs }
            ].map((item, i) => (
              <React.Fragment key={item.label}>
                {i > 0 && <span className="text-slate-700 font-normal">:</span>}
                <div className="text-center min-w-[38px]">
                  <div className="text-lg sm:text-xl font-semibold font-mono text-[#D4AF37]">
                    {String(item.val).padStart(2, '0')}
                  </div>
                  <div className="text-[9px] uppercase tracking-widest text-slate-500 font-medium">
                    {item.label}
                  </div>
                </div>
              </React.Fragment>
            ))}
          </div>
        </section>

        {confirmedPass ? (
          <div className="space-y-6">
            <AlumniPassCard
              record={confirmedPass}
              onShuffleGreeting={shuffleGreeting}
              onEditDetails={resetForm}
            />

            {/* Who's Here From Your Batch / Course */}
            <div className="max-w-xl mx-auto rounded-3xl bg-[#0A0A0D] p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#3B82F6]" />
                  <span className="text-xs font-medium text-white">
                    {batchmatesPreview.length > 0
                      ? `On Campus Today (${confirmedPass.course})`
                      : 'Batchmates Wall'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    window.location.hash = '#batchmates';
                    setRoute('batchmates');
                  }}
                  className="text-xs font-medium text-[#D4AF37] hover:underline cursor-pointer"
                >
                  View All Batchmates →
                </button>
              </div>

              {batchmatesPreview.length === 0 ? (
                <p className="text-xs text-slate-500">
                  You&apos;re among the first from your batch to check in! Others from {confirmedPass.course} will appear here as they arrive.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {batchmatesPreview.map((b) => (
                    <div
                      key={b.id || b.passCode}
                      className="rounded-xl bg-black px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">{b.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {b.course}{b.batchYear ? ` · ${b.batchYear}` : ''}
                        </div>
                      </div>
                      {b.category === 'Platinum' ? (
                        <Crown className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                      ) : (
                        <Award className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <section className="max-w-xl mx-auto">
            {showInlineGuide && (
              <div className="pointer-events-none flex items-center justify-center gap-6 mb-2 text-[10px] text-slate-400">
                <span>↓ 273 Master List (Mobile / Name)</span>
                <span className="text-slate-600">|</span>
                <span>↓ Auto Tier by Batch Year</span>
              </div>
            )}
            <div className="flex justify-center gap-8 mb-7 text-xs font-medium tracking-wider uppercase">
              <button
                type="button"
                onClick={() => {
                  setMode('prereg');
                  setErrorMsg('');
                }}
                className={`pb-2 cursor-pointer transition-colors ${
                  mode === 'prereg'
                    ? 'text-[#D4AF37] border-b-2 border-[#D4AF37]'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                Pre-Registered Check-In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('walkin');
                  setSelectedAlum(null);
                  setPassCode('');
                  setErrorMsg('');
                }}
                className={`pb-2 cursor-pointer transition-colors ${
                  mode === 'walkin'
                    ? 'text-[#D4AF37] border-b-2 border-[#D4AF37]'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                Walk-In / New Entry
              </button>
            </div>

            {mode === 'prereg' && !selectedAlum ? (
              <div className="rounded-3xl bg-[#0A0A0D] p-7 sm:p-9 space-y-6">
                <div className="space-y-1.5 text-center">
                  <h2 className="font-display text-2xl font-normal text-white">
                    Welcome Back
                  </h2>
                  <p className="text-xs text-slate-400 font-normal">
                    Enter your 10-digit mobile number or full name to retrieve your pass.
                  </p>
                </div>

                <div className="flex items-center rounded-2xl bg-black px-4 py-3.5 focus-within:ring-1 focus-within:ring-[#D4AF37]">
                  <input
                    type="text"
                    value={lookupQuery}
                    onChange={(e) => handleLookupChange(e.target.value)}
                    placeholder="Mobile number or full name"
                    className="w-full bg-transparent text-base font-medium text-white tracking-wide focus:outline-none"
                    autoFocus
                  />
                </div>

                {/* Returning Alumni: Already Checked In -> View My Pass */}
                {existingPassMatch && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedPass(existingPassMatch);
                      getPublicBatchmates().then((all) => {
                        setBatchmatesPreview(all.filter((b) => b.passCode !== existingPassMatch.passCode).slice(0, 4));
                      });
                    }}
                    className="w-full p-4 rounded-2xl bg-[#D4AF37]/15 hover:bg-[#D4AF37]/20 flex items-center justify-between gap-3 cursor-pointer transition-colors text-left"
                  >
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.18em] text-[#D4AF37] font-medium">
                        Already Checked In
                      </div>
                      <div className="text-sm font-medium text-white mt-0.5">
                        View {existingPassMatch.name}&apos;s {existingPassMatch.category} Pass
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  </button>
                )}

                {matches.length > 0 && !existingPassMatch && (
                  <div className="space-y-2.5">
                    {matches.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSelectMatch(m)}
                        className="w-full text-left p-4 rounded-2xl bg-[#111116] hover:bg-[#171720] flex items-center justify-between gap-4 cursor-pointer transition-colors"
                      >
                        <div>
                          <div className="font-medium text-sm text-white flex items-center gap-2">
                            <span>{m.name}</span>
                            {m.category === 'Platinum' ? (
                              <Crown className="w-3.5 h-3.5 text-slate-200" />
                            ) : (
                              <Award className="w-3.5 h-3.5 text-[#D4AF37]" />
                            )}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            <span className="text-[#3B82F6] font-medium">{m.course}</span> · {m.category} · {maskPhone(m.phone)}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#D4AF37] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {(normalizePhone(lookupQuery).length >= 10 || lookupQuery.trim().length >= 4) && matches.length === 0 && !existingPassMatch && (
                  <div className="text-center space-y-2 pt-1">
                    <p className="text-xs text-slate-400">
                      Not found in the confirmed list.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const d = normalizePhone(lookupQuery);
                        if (d.length >= 10) setPhone(d);
                        else setName(lookupQuery.trim());
                        setMode('walkin');
                      }}
                      className="text-xs font-medium text-[#D4AF37] hover:underline cursor-pointer"
                    >
                      Continue as Walk-In Guest →
                    </button>
                  </div>
                )}

                {/* Quick Demo Fill for Fast Testing */}
                <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-center gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                    Quick Demo:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleLookupChange('9650002538')}
                    className="px-3 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[11px] text-slate-200 font-semibold cursor-pointer"
                  >
                    Platinum (Saurabh)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLookupChange('9625333483')}
                    className="px-3 py-1 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[11px] text-[#D4AF37] font-semibold cursor-pointer"
                  >
                    Gold (Anuj)
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleConfirmCheckin}
                className="rounded-3xl bg-[#0A0A0D] p-7 sm:p-9 space-y-5"
              >
                <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
                      {selectedAlum
                        ? `${selectedAlum.category} Tier (Verified) · ${selectedAlum.passCode}`
                        : `Auto Tier: ${resolvedCategory} ${batchYear ? `(Batch ${batchYear})` : '(By Passing Year)'}`}
                    </div>
                    <div className="text-lg font-bold text-white">
                      {selectedAlum ? selectedAlum.name : 'Walk-In Check-In'}
                    </div>
                  </div>
                  {selectedAlum && (
                    <button
                      type="button"
                      onClick={() => setSelectedAlum(null)}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Change
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1.5">Full Name *</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black text-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1.5">Mobile Number *</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black text-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1.5">Course *</label>
                    <select
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black text-white focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
                    >
                      {COURSES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                      {!COURSES.includes(course) && <option value={course}>{course}</option>}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1.5">
                      Batch / Passing Year {!selectedAlum && '*'}
                    </label>
                    <input
                      type="number"
                      min="1990"
                      max="2026"
                      value={batchYear}
                      onChange={(e) => setBatchYear(e.target.value)}
                      placeholder="e.g. 2012"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black text-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
                      required={!selectedAlum}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-400 font-semibold mb-1.5">Organization &amp; Role (Optional)</label>
                    <input
                      type="text"
                      value={companyRole}
                      onChange={(e) => setCompanyRole(e.target.value)}
                      placeholder="e.g. Director, Acme Tech"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black text-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
                    />
                  </div>
                </div>

                {/* Spouse Entry */}
                <div className="rounded-2xl bg-black p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-200">
                      Attending with Spouse?
                    </span>
                    <button
                      type="button"
                      onClick={() => setBringingSpouse((v) => !v)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                        bringingSpouse
                          ? 'bg-[#D4AF37] text-black'
                          : 'bg-[#121218] text-slate-400'
                      }`}
                    >
                      {bringingSpouse ? 'Yes, With Spouse' : 'Solo'}
                    </button>
                  </div>
                  {bringingSpouse && (
                    <input
                      type="text"
                      value={spouseName}
                      onChange={(e) => setSpouseName(e.target.value)}
                      placeholder="Spouse's Full Name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0D] text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
                    />
                  )}
                </div>

                {errorMsg && (
                  <p className="text-xs font-semibold text-rose-400">{errorMsg}</p>
                )}

                <button
                  type="submit"
                  className={`w-full py-3.5 rounded-2xl text-black font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    resolvedCategory === 'Platinum'
                      ? 'bg-slate-200 hover:bg-white'
                      : 'bg-[#D4AF37] hover:bg-[#E5C158]'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>Issue {resolvedCategory} Gate Pass</span>
                </button>
              </form>
            )}
          </section>
        )}

        {/* Minimal Non-Blocking Flow Diagram for Director / Faculty Review */}
        {showInlineGuide && !confirmedPass && (
          <section className="max-w-3xl mx-auto rounded-2xl bg-[#07070A] px-5 py-4 space-y-2.5">
            <div className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-medium text-center">
              Portal Flow Overview (Director &amp; Faculty Guide)
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-300">
              <span className="px-2.5 py-1 rounded-lg bg-black text-white">1. Mobile / Name Lookup</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span className="px-2.5 py-1 rounded-lg bg-black text-white">2. Auto Platinum / Gold + Spouse</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span className="px-2.5 py-1 rounded-lg bg-black text-white">3. VIP QR Pass &amp; Batchmates</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span className="px-2.5 py-1 rounded-lg bg-black text-white">4. Host Desk (Scan &amp; Excel)</span>
            </div>
          </section>
        )}

        {/* Grounded Event-Day Flow Strip */}
        <section className="max-w-3xl mx-auto pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center sm:text-left">
          <div className="rounded-2xl bg-[#07070A] p-4 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#3B82F6]">
              11:00 AM · Welcome
            </div>
            <div className="text-xs font-semibold text-white">Gate Check-In &amp; Kit</div>
            <div className="text-[11px] text-slate-500">
              Show your Platinum or Gold pass at the Main Welcome Desk.
            </div>
          </div>
          <div className="rounded-2xl bg-[#07070A] p-4 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
              12:00 PM · Gala
            </div>
            <div className="text-xs font-semibold text-white">Alumni Felicitation</div>
            <div className="text-[11px] text-slate-500">
              Reunion addresses, batch memories &amp; campus tour.
            </div>
          </div>
          <div className="rounded-2xl bg-[#07070A] p-4 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#3B82F6]">
              01:30 PM · Hospitality
            </div>
            <div className="text-xs font-semibold text-white">Gala Lunch (With Spouse)</div>
            <div className="text-[11px] text-slate-500">
              Complimentary lunch &amp; networking at IMS Ghaziabad, NH-9.
            </div>
          </div>
        </section>
      </main>

      <footer className="py-6 text-center text-[11px] text-slate-600">
        IMS Ghaziabad (University Courses Campus) · Alumni Relations Cell: +91-9667311212
      </footer>

      {/* Public Entrance Registration QR Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#0A0A0E] p-6 space-y-5 text-center shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37] font-semibold">
                Check-In QR Code
              </span>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-2xl text-white">Mega Alumni Meet 2027</h3>
              <p className="text-xs text-slate-400">Scan to open check-in &amp; claim your VIP pass</p>
            </div>
            <div className="inline-block bg-white p-4 rounded-2xl shadow-xl">
              <QRCodeSVG
                value={typeof window !== 'undefined' ? window.location.origin : 'https://mega-alumni-meet-2027.vercel.app'}
                size={190}
                level="H"
              />
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-xs font-semibold text-black flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print QR Standee</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
