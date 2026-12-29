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

  const [mode, setMode] = useState('prereg');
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

  const resolvedCategory = selectedAlum ? selectedAlum.category : inferTierFromBatchYear(batchYear);

  if (isBooting) {
    return (
      <div className="min-h-screen bg-[#F0F8FF] flex flex-col items-center justify-center px-6 relative overflow-hidden">
        <div className="w-72 h-72 rounded-full bg-[#000044]/10 blur-3xl absolute pointer-events-none" />
        <div className="relative flex flex-col items-center space-y-6">
          <img
            src="/logos/ims-ucc.png"
            alt="IMS Ghaziabad"
            className="h-24 sm:h-28 w-auto object-contain"
          />
          <div className="text-center space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#000044]">
              Alumni Relations Cell
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-normal text-[#000044]">
              Mega Alumni Carnival <span className="text-[#000044]">2027</span>
            </h2>
          </div>
          <div className="w-48 h-0.5 bg-[#000044]/10 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#000044] via-[#C6972C] to-[#D4AF37] animate-load-bar" />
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
    setBatchYear(alum.batch || '');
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
    <div className="min-h-screen bg-[#F0F8FF] text-[#000044] flex flex-col">
      {/* Hi-Res Institutional Masthead on Alice Blue Liquid Glass */}
      <header className="bg-[#F0F8FF]/75 backdrop-blur-md pt-4 pb-2">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex flex-wrap items-center justify-center sm:justify-between gap-4 sm:gap-3">
            <div className="flex items-center gap-4 order-2 sm:order-1">
              <img src="/logos/years-37.png" alt="37 Years of Academic Excellence" className="h-10 sm:h-12 w-auto object-contain" />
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
        <div className="flex flex-col items-center sm:items-end gap-2">
          <div className="flex flex-wrap justify-center sm:justify-end items-center gap-2">
            <button
              type="button"
              onClick={() => setShowInlineGuide((v) => !v)}
              className="px-3 py-1.5 rounded-full liquid-glass text-[11px] font-medium text-[#000044]/75 hover:text-[#000044] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {showInlineGuide ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              <span>{showInlineGuide ? 'Hide Guide' : 'Show Guide'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="px-3 py-1.5 rounded-full liquid-glass text-[11px] font-semibold text-[#000044] hover:bg-white flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <QrCode className="w-3.5 h-3.5 text-[#000044]" />
              <span>QR Standee</span>
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.hash = '#admin';
                setRoute('admin');
              }}
              className="px-3.5 py-1.5 rounded-full bg-[#000044] hover:bg-[#000066] text-white text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
            >
              <Lock className="w-3 h-3 text-[#D4AF37]" />
              <span>Host Desk</span>
            </button>
          </div>

          {showInlineGuide && (
            <div className="pointer-events-none flex flex-wrap justify-center sm:justify-end gap-3 text-[10px]">
              <span className="text-[#000044]/80 font-medium">↑ Printable Gate QR</span>
              <span className="text-[#8F650D] font-semibold">↑ Host Desk (PIN: 2027 · Pre-Reg, Scan &amp; Excel)</span>
            </div>
          )}
        </div>

        {/* Editorial Title + Live Countdown */}
        <section className="text-center space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#000044]">
            IMS Ghaziabad · Alumni Relations Cell
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-normal text-[#000044] tracking-tight">
            Mega Alumni Carnival <span className="text-[#A67B16]">2027</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-700 font-normal">
            Sunday, 10th Jan 2027 &nbsp;·&nbsp; 11:00 AM Onwards (Followed by Lunch) &nbsp;·&nbsp; NH-9, Ghaziabad
          </p>

          {/* Compact Live Countdown */}
          <div className="inline-flex items-center gap-3 sm:gap-5 px-6 py-3 rounded-2xl liquid-glass mt-1">
            {[
              { label: 'Days', val: countdown.days },
              { label: 'Hrs', val: countdown.hours },
              { label: 'Mins', val: countdown.mins },
              { label: 'Secs', val: countdown.secs }
            ].map((item, i) => (
              <React.Fragment key={item.label}>
                {i > 0 && <span className="text-[#000044]/25 font-normal">:</span>}
                <div className="text-center min-w-[38px]">
                  <div className="text-lg sm:text-xl font-semibold font-mono text-[#000044]">
                    {String(item.val).padStart(2, '0')}
                  </div>
                  <div className="text-[9px] uppercase tracking-widest text-[#8F650D] font-semibold">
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
            <div className="max-w-xl mx-auto rounded-3xl liquid-glass p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#000044]" />
                  <span className="text-xs font-semibold text-[#000044]">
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
                  className="text-xs font-semibold text-[#000044] hover:underline cursor-pointer"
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
                      className="rounded-xl bg-[#F0F8FF] px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#000044] truncate">{b.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {b.course}{b.batchYear ? ` · ${b.batchYear}` : ''}
                        </div>
                      </div>
                      {b.category === 'Platinum' ? (
                        <Crown className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                      ) : (
                        <Award className="w-3.5 h-3.5 text-[#C6972C] shrink-0" />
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
              <div className="pointer-events-none flex items-center justify-center gap-6 mb-2 text-[10px] text-slate-500">
                <span>↓ 273 Master List (Mobile / Name)</span>
                <span className="text-slate-300">|</span>
                <span>↓ Auto Tier by Batch Year</span>
              </div>
            )}
            <div className="flex justify-center gap-8 mb-7 text-xs font-semibold tracking-wider uppercase">
              <button
                type="button"
                onClick={() => {
                  setMode('prereg');
                  setErrorMsg('');
                }}
                className={`pb-2 cursor-pointer transition-colors ${
                  mode === 'prereg'
                    ? 'text-[#000044] border-b-2 border-[#000044]'
                    : 'text-slate-500 hover:text-[#000044]'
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
                    ? 'text-[#000044] border-b-2 border-[#000044]'
                    : 'text-slate-500 hover:text-[#000044]'
                }`}
              >
                Walk-In / New Entry
              </button>
            </div>

            {mode === 'prereg' && !selectedAlum ? (
              <div className="rounded-3xl liquid-glass p-7 sm:p-9 space-y-6 shadow-sm">
                <div className="space-y-1.5 text-center">
                  <h2 className="font-display text-2xl font-normal text-[#000044]">
                    Welcome Back
                  </h2>
                  <p className="text-xs text-slate-500 font-normal">
                    Enter your 10-digit mobile number or full name to retrieve your pass.
                  </p>
                </div>

                <div className="flex items-center rounded-2xl bg-[#F0F8FF] px-4 py-3.5 focus-within:ring-1 focus-within:ring-[#000044]">
                  <input
                    type="text"
                    value={lookupQuery}
                    onChange={(e) => handleLookupChange(e.target.value)}
                    placeholder="Mobile number or full name"
                    className="w-full bg-transparent text-base font-medium text-[#000044] tracking-wide focus:outline-none placeholder:text-slate-400"
                    autoFocus
                  />
                </div>

                {existingPassMatch && (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedPass(existingPassMatch);
                      getPublicBatchmates().then((all) => {
                        setBatchmatesPreview(all.filter((b) => b.passCode !== existingPassMatch.passCode).slice(0, 4));
                      });
                    }}
                    className="w-full p-4 rounded-2xl bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 flex items-center justify-between gap-3 cursor-pointer transition-colors text-left"
                  >
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.18em] text-[#9A6F10] font-semibold">
                        Already Checked In
                      </div>
                      <div className="text-sm font-semibold text-[#000044] mt-0.5">
                        View {existingPassMatch.name}&apos;s {existingPassMatch.category} Pass
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#000044] shrink-0" />
                  </button>
                )}

                {matches.length > 0 && !existingPassMatch && (
                  <div className="space-y-2.5">
                    {matches.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSelectMatch(m)}
                        className="w-full text-left p-4 rounded-2xl bg-[#F0F8FF] hover:bg-[#E5F1FC] flex items-center justify-between gap-4 cursor-pointer transition-colors"
                      >
                        <div>
                          <div className="font-semibold text-sm text-[#000044] flex items-center gap-2">
                            <span>{m.name}</span>
                            {m.category === 'Platinum' ? (
                              <Crown className="w-3.5 h-3.5 text-slate-700" />
                            ) : (
                              <Award className="w-3.5 h-3.5 text-[#C6972C]" />
                            )}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            <span className="text-[#000044] font-semibold">{m.course}</span> · {m.category} · {maskPhone(m.phone)}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#000044] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {(normalizePhone(lookupQuery).length >= 10 || lookupQuery.trim().length >= 4) && matches.length === 0 && !existingPassMatch && (
                  <div className="text-center space-y-2 pt-1">
                    <p className="text-xs text-slate-500">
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
                      className="text-xs font-semibold text-[#000044] hover:underline cursor-pointer"
                    >
                      Continue as Walk-In Guest →
                    </button>
                  </div>
                )}

                {/* Quick Demo Fill */}
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    Quick Demo:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleLookupChange('9582112687')}
                    className="px-3 py-1 rounded-lg bg-[#000044] hover:bg-[#000066] text-[11px] text-white font-semibold cursor-pointer"
                  >
                    Vishal Sachdeva (9582112687)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLookupChange('9650002538')}
                    className="px-3 py-1 rounded-lg bg-[#F0F8FF] hover:bg-[#E1EEF9] text-[11px] text-[#000044] font-medium cursor-pointer"
                  >
                    Platinum (Saurabh)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLookupChange('9625333483')}
                    className="px-3 py-1 rounded-lg bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 text-[11px] text-[#8F650D] font-semibold cursor-pointer"
                  >
                    Gold (Anuj)
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleConfirmCheckin}
                className="rounded-3xl liquid-glass p-7 sm:p-9 space-y-5 shadow-sm"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.2em] text-[#000044] font-semibold">
                      {selectedAlum
                        ? `${selectedAlum.category} Tier (Verified) · ${selectedAlum.passCode}`
                        : `Auto Tier: ${resolvedCategory} ${batchYear ? `(Batch ${batchYear})` : '(By Passing Year)'}`}
                    </div>
                    <div className="text-lg font-semibold text-[#000044]">
                      {selectedAlum ? selectedAlum.name : 'Walk-In Check-In'}
                    </div>
                  </div>
                  {selectedAlum && (
                    <button
                      type="button"
                      onClick={() => setSelectedAlum(null)}
                      className="text-xs text-slate-500 hover:text-[#000044] cursor-pointer"
                    >
                      Change
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-slate-600 font-medium mb-1.5">Full Name *</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F0F8FF] text-[#000044] focus:outline-none focus:ring-1 focus:ring-[#000044]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-medium mb-1.5">Mobile Number *</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F0F8FF] text-[#000044] focus:outline-none focus:ring-1 focus:ring-[#000044]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-medium mb-1.5">Course *</label>
                    <select
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F0F8FF] text-[#000044] focus:outline-none focus:ring-1 focus:ring-[#000044]"
                    >
                      {COURSES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                      {!COURSES.includes(course) && <option value={course}>{course}</option>}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-600 font-medium mb-1.5">
                      Batch / Passing Year {!selectedAlum && '*'}
                    </label>
                    <input
                      type="text"
                      value={batchYear}
                      onChange={(e) => setBatchYear(e.target.value)}
                      placeholder="e.g. 2012 or 2005-2008"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F0F8FF] text-[#000044] focus:outline-none focus:ring-1 focus:ring-[#000044]"
                      required={!selectedAlum}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-600 font-medium mb-1.5">Organization &amp; Role (Optional)</label>
                    <input
                      type="text"
                      value={companyRole}
                      onChange={(e) => setCompanyRole(e.target.value)}
                      placeholder="e.g. Director, Acme Tech"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F0F8FF] text-[#000044] focus:outline-none focus:ring-1 focus:ring-[#000044]"
                    />
                  </div>
                </div>

                {/* Spouse Entry */}
                <div className="rounded-2xl bg-[#F0F8FF] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#000044]">
                      Attending with Spouse?
                    </span>
                    <button
                      type="button"
                      onClick={() => setBringingSpouse((v) => !v)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                        bringingSpouse
                          ? 'bg-[#D4AF37] text-black'
                          : 'bg-white text-slate-600'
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
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white text-xs text-[#000044] focus:outline-none focus:ring-1 focus:ring-[#000044]"
                    />
                  )}
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-rose-600">{errorMsg}</p>
                )}

                <button
                  type="submit"
                  className={`w-full py-3.5 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm ${
                    resolvedCategory === 'Platinum'
                      ? 'bg-[#000044] hover:bg-[#000066] text-white'
                      : 'bg-[#000044] hover:bg-[#000066] text-white'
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
          <section className="max-w-3xl mx-auto rounded-2xl liquid-glass px-5 py-4 space-y-2.5 shadow-2xs">
            <div className="text-[10px] uppercase tracking-[0.2em] text-[#000044] font-semibold text-center">
              Portal Flow Overview (Director &amp; Faculty Guide)
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-700">
              <span className="px-2.5 py-1 rounded-lg bg-[#F0F8FF] font-medium">1. Mobile / Name Lookup</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#000044]" />
              <span className="px-2.5 py-1 rounded-lg bg-[#F0F8FF] font-medium">2. Auto Platinum / Gold + Spouse</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C6972C]" />
              <span className="px-2.5 py-1 rounded-lg bg-[#F0F8FF] font-medium">3. VIP QR Pass &amp; Batchmates</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#000044]" />
              <span className="px-2.5 py-1 rounded-lg bg-[#F0F8FF] font-medium">4. Host Desk (Pre-Reg, Scan &amp; Excel)</span>
            </div>
          </section>
        )}

        {/* Official Carnival Creative Showcase */}
        <section className="max-w-3xl mx-auto pt-2">
          <div className="rounded-3xl overflow-hidden shadow-lg liquid-glass p-2">
            <img
              src="/logos/carnival-banner.jpg"
              alt="IMS Ghaziabad Mega Alumni Carnival 2027"
              className="w-full h-auto rounded-2xl object-cover"
            />
          </div>
        </section>

        {/* Grounded Event-Day Flow Strip */}
        <section className="max-w-3xl mx-auto pt-2 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center sm:text-left">
          <div className="rounded-2xl liquid-glass p-4 space-y-1 shadow-2xs">
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#000044]">
              11:00 AM · Welcome
            </div>
            <div className="text-xs font-semibold text-[#000044]">Gate Check-In &amp; Kit</div>
            <div className="text-[11px] text-slate-500">
              Show your Platinum or Gold pass at the Main Welcome Desk.
            </div>
          </div>
          <div className="rounded-2xl liquid-glass p-4 space-y-1 shadow-2xs">
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#000044]">
              12:00 PM · Gala
            </div>
            <div className="text-xs font-semibold text-[#000044]">Alumni Felicitation</div>
            <div className="text-[11px] text-slate-500">
              Reunion addresses, batch memories &amp; campus tour.
            </div>
          </div>
          <div className="rounded-2xl liquid-glass p-4 space-y-1 shadow-2xs">
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#000044]">
              01:30 PM · Hospitality
            </div>
            <div className="text-xs font-semibold text-[#000044]">Gala Lunch (With Spouse)</div>
            <div className="text-[11px] text-slate-500">
              Complimentary lunch &amp; networking at IMS Ghaziabad, NH-9.
            </div>
          </div>
        </section>
      </main>

      <footer className="py-6 text-center text-[11px] text-slate-500">
        IMS Ghaziabad (University Courses Campus) · Alumni Relations Cell: +91-9667311212
      </footer>

      {/* Public Entrance Registration QR Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#F0F8FF] p-6 space-y-5 text-center shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#000044] font-semibold">
                Check-In QR Code
              </span>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-[#000044] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-2xl text-[#000044]">Mega Alumni Carnival 2027</h3>
              <p className="text-xs text-slate-500">Scan to open check-in &amp; claim your VIP pass</p>
            </div>
            <div className="inline-block bg-white p-4 rounded-2xl shadow-md">
              <QRCodeSVG
                value={typeof window !== 'undefined' ? window.location.origin : 'https://mega-alumni-meet-2027.vercel.app'}
                size={190}
                level="H"
              />
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#C6972C] text-xs font-semibold text-black flex items-center justify-center gap-1.5 cursor-pointer"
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
