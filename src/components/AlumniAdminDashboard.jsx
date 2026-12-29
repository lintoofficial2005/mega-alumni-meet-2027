import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import { QRCodeSVG } from 'qrcode.react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Lock,
  Unlock,
  Download,
  ArrowLeft,
  Users,
  Crown,
  Award,
  CheckCircle2,
  Search,
  Trash2,
  QrCode,
  ScanLine,
  X,
  Printer,
  FileSpreadsheet,
  Mail,
  Phone
} from 'lucide-react';
import { PREREGISTERED_ALUMNI } from '../data/preregisteredAlumni';
import { getAllCheckins, deleteCheckin, clearAllCheckins } from '../db/alumniDb';

const ADMIN_PINS = ['2027', '9667', '1990'];

export default function AlumniAdminDashboard({ onBack }) {
  const [unlocked, setUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem('alumni_admin_unlocked') === '1';
    } catch {
      return false;
    }
  });
  const [pin, setPin] = useState('');
  const [pinErr, setPinErr] = useState('');
  const [checkins, setCheckins] = useState([]);
  const [tab, setTab] = useState('checkedin'); // 'checkedin' | 'prereg_details'
  const [tierFilter, setTierFilter] = useState('All');
  const [courseFilter, setCourseFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [showStandeeModal, setShowStandeeModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState('');
  const [manualPassCode, setManualPassCode] = useState('');
  const standeeRef = useRef(null);

  const loadCheckins = async () => {
    const rows = await getAllCheckins();
    setCheckins(rows);
  };

  useEffect(() => {
    if (!unlocked) return;
    loadCheckins();
  }, [unlocked]);

  useEffect(() => {
    if (!showScannerModal) return undefined;
    let scanner = null;
    let active = true;

    const startScanner = async () => {
      try {
        setScanError('');
        scanner = new Html5Qrcode('alumni-qr-reader');
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            if (!active) return;
            try {
              const parsed = JSON.parse(decodedText);
              setScanResult(parsed);
            } catch {
              setScanResult({ passCode: decodedText, name: 'Scanned QR', category: 'Gold' });
            }
          },
          () => {}
        );
      } catch (err) {
        if (active) {
          setScanError(err?.message || 'Camera unavailable. Use Pass ID lookup below.');
        }
      }
    };

    startScanner();
    return () => {
      active = false;
      if (scanner && scanner.isScanning) {
        scanner.stop().catch(() => {});
      }
    };
  }, [showScannerModal]);

  const handleUnlock = (e) => {
    e.preventDefault();
    if (ADMIN_PINS.includes(pin.trim())) {
      setUnlocked(true);
      setPinErr('');
      try {
        sessionStorage.setItem('alumni_admin_unlocked', '1');
      } catch {
        // ignore
      }
    } else {
      setPinErr('Invalid Admin PIN (Demo PIN: 2027)');
    }
  };

  const handleLock = () => {
    setUnlocked(false);
    try {
      sessionStorage.removeItem('alumni_admin_unlocked');
    } catch {
      // ignore
    }
  };

  const handleDeleteRow = async (row) => {
    if (!window.confirm(`Remove check-in for ${row.name}?`)) return;
    await deleteCheckin(row.id);
    loadCheckins();
  };

  const handleClearAll = async () => {
    if (checkins.length === 0) return;
    if (!window.confirm(`Clear all ${checkins.length} checked-in records? This cannot be undone.`)) return;
    await clearAllCheckins();
    loadCheckins();
  };

  const handleManualVerifyPass = (e) => {
    e.preventDefault();
    const q = manualPassCode.trim().toLowerCase();
    if (!q) return;
    const foundChecked = checkins.find((c) => (c.passCode || '').toLowerCase() === q);
    if (foundChecked) {
      setScanResult({
        passCode: foundChecked.passCode,
        name: foundChecked.name,
        category: foundChecked.category,
        course: foundChecked.course,
        spouse: foundChecked.bringingSpouse ? foundChecked.spouseName || 'With Spouse' : 'Solo'
      });
      return;
    }
    const foundMaster = PREREGISTERED_ALUMNI.find((a) => (a.passCode || '').toLowerCase() === q);
    if (foundMaster) {
      setScanResult({
        passCode: foundMaster.passCode,
        name: foundMaster.name,
        category: foundMaster.category,
        course: foundMaster.course,
        spouse: 'Pre-Registered (Not Checked In Yet)'
      });
      return;
    }
    setScanError(`No pass found matching "${manualPassCode.trim()}".`);
  };

  const handleDownloadStandee = () => {
    const svg = standeeRef.current?.querySelector('svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    const W = 1200;
    const H = 1560;
    canvas.width = W;
    canvas.height = H;

    img.onload = () => {
      ctx.fillStyle = '#F0F8FF';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#000044';
      ctx.fillRect(0, 0, W, 14);
      ctx.fillStyle = '#C6972C';
      ctx.fillRect(0, H - 14, W, 14);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#000044';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('IMS GHAZIABAD · UNIVERSITY COURSES CAMPUS', W / 2, 110);

      ctx.fillStyle = '#000044';
      ctx.font = 'bold 58px serif';
      ctx.fillText('Mega Alumni Carnival 2027', W / 2, 195);

      ctx.fillStyle = '#A17615';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('SCAN TO CHECK IN & CLAIM YOUR VIP PASS', W / 2, 265);

      const cardX = 220;
      const cardY = 360;
      const cardW = 760;
      const cardH = 760;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cardX, cardY, cardW, cardH);
      ctx.drawImage(img, cardX + 55, cardY + 55, cardW - 110, cardH - 110);

      ctx.fillStyle = '#000044';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('Sunday, 10th Jan 2027  ·  11:00 AM Onwards (Followed by Lunch)', W / 2, 1230);
      ctx.fillStyle = '#525B6B';
      ctx.font = '24px sans-serif';
      ctx.fillText('IMS Ghaziabad, NH-9, Ghaziabad', W / 2, 1290);
      ctx.fillStyle = '#000044';
      ctx.font = '22px monospace';
      ctx.fillText(window.location.origin, W / 2, 1420);

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = 'IMS_Mega_Alumni_Carnival_2027_QR_Standee.png';
      link.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  const stats = useMemo(() => {
    const spouseCount = checkins.filter((c) => c.bringingSpouse).length;
    const platChecked = checkins.filter((c) => c.category === 'Platinum').length;
    const goldChecked = checkins.filter((c) => c.category === 'Gold').length;
    return {
      totalPreReg: PREREGISTERED_ALUMNI.length,
      checkedIn: checkins.length,
      spouses: spouseCount,
      headcount: checkins.length + spouseCount,
      platChecked,
      goldChecked,
      platMaster: PREREGISTERED_ALUMNI.filter((a) => a.category === 'Platinum').length,
      goldMaster: PREREGISTERED_ALUMNI.filter((a) => a.category === 'Gold').length
    };
  }, [checkins]);

  // Structured Pre-Reg breakdown by Course Sheet
  const preRegSheetSummary = useMemo(() => {
    const groups = {};
    PREREGISTERED_ALUMNI.forEach((r) => {
      const sheet = r.sheet || r.course || 'Other';
      if (!groups[sheet]) {
        groups[sheet] = {
          sheet,
          courseLabel: r.course,
          total: 0,
          platinum: 0,
          gold: 0,
          withEmail: 0,
          missingPhone: 0
        };
      }
      const g = groups[sheet];
      g.total += 1;
      if (r.category === 'Platinum') g.platinum += 1;
      else g.gold += 1;
      if (r.email) g.withEmail += 1;
      if (!r.phone || r.phone.length < 10) g.missingPhone += 1;
    });
    return Object.values(groups);
  }, []);

  const preRegStats = useMemo(() => ({
    total: PREREGISTERED_ALUMNI.length,
    platinum: PREREGISTERED_ALUMNI.filter((a) => a.category === 'Platinum').length,
    gold: PREREGISTERED_ALUMNI.filter((a) => a.category === 'Gold').length,
    withEmail: PREREGISTERED_ALUMNI.filter((a) => Boolean(a.email)).length,
    missingPhone: PREREGISTERED_ALUMNI.filter((a) => !a.phone || a.phone.length < 10).length
  }), []);

  const courseBreakdown = useMemo(() => {
    const source = tab === 'checkedin' ? checkins : PREREGISTERED_ALUMNI;
    const map = {};
    source.forEach((r) => {
      const c = r.course || 'Other';
      map[c] = (map[c] || 0) + 1;
    });
    return Object.entries(map)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
  }, [tab, checkins]);

  const displayedRows = useMemo(() => {
    const base = tab === 'checkedin' ? checkins : PREREGISTERED_ALUMNI;
    const q = search.trim().toLowerCase();
    return base.filter((r) => {
      if (tierFilter !== 'All' && r.category !== tierFilter) return false;
      if (tab === 'prereg_details' && courseFilter !== 'All' && (r.sheet || r.course) !== courseFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (r.name || '').toLowerCase().includes(q) ||
        (r.phone || '').includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.course || '').toLowerCase().includes(q) ||
        (r.batch || '').toLowerCase().includes(q) ||
        (r.status || '').toLowerCase().includes(q) ||
        (r.passCode || '').toLowerCase().includes(q)
      );
    });
  }, [tab, checkins, tierFilter, courseFilter, search]);

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();
    const checkedSheet = XLSX.utils.json_to_sheet(
      checkins.map((r, i) => ({
        'S.No': i + 1,
        'Pass ID': r.passCode,
        'Name': r.name,
        'Category': r.category,
        'Course': r.course,
        'Batch': r.batchYear || '',
        'Mobile': r.phone,
        'Email': r.email || '',
        'With Spouse': r.bringingSpouse ? 'Yes' : 'No',
        'Spouse Name': r.spouseName || '',
        'Company / Role': r.companyRole || '',
        'Checked In At': r.checkedInAt ? new Date(r.checkedInAt).toLocaleString('en-IN') : ''
      }))
    );
    XLSX.utils.book_append_sheet(wb, checkedSheet, 'Checked_In_Alumni');

    const masterSheet = XLSX.utils.json_to_sheet(
      PREREGISTERED_ALUMNI.map((r, i) => ({
        'S.No': i + 1,
        'Pass ID': r.passCode,
        'Name': r.name,
        'Category': r.category,
        'Course': r.course,
        'Sheet': r.sheet,
        'Mobile': r.phone || r.rawPhone || '',
        'Email': r.email || '',
        'Confirmation Status': r.status
      }))
    );
    XLSX.utils.book_append_sheet(wb, masterSheet, 'Master_Invitees_273');
    XLSX.writeFile(wb, 'IMS_Mega_Alumni_Carnival_2027_Report.xlsx');
  };

  const publicUrl = typeof window !== 'undefined' ? window.location.origin : 'https://mega-alumni-meet-2027.vercel.app';

  return (
    <div className="min-h-screen bg-[#F0F8FF] text-[#000044] flex flex-col">
      <header className="bg-[#F0F8FF]/95 backdrop-blur-md px-4 sm:px-8 py-4 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#000044]">
              IMS Ghaziabad • Alumni Relations Cell
            </div>
            <h1 className="font-display text-2xl font-normal text-[#000044]">
              Mega Alumni Carnival <span className="text-[#000044]">2027</span> — Host Desk
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {unlocked && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setScanResult(null);
                    setScanError('');
                    setShowScannerModal(true);
                  }}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-[#E1EEF9] text-[#000044] text-xs font-medium flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <ScanLine className="w-3.5 h-3.5 text-[#000044]" />
                  <span>Scan Pass</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowStandeeModal(true)}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-[#E1EEF9] text-[#000044] text-xs font-medium flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <QrCode className="w-3.5 h-3.5 text-[#000044]" />
                  <span>QR Standee</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="px-3.5 py-2 rounded-xl bg-[#000044] hover:bg-[#000066] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Excel</span>
                </button>
                {checkins.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    title="Clear all checked-in records"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLock}
                  className="px-3 py-2 rounded-xl bg-[#E1EEF9] hover:bg-[#D3E5F7] text-[#000044] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Lock</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onBack}
              className="px-3.5 py-2 rounded-xl bg-[#000044] hover:bg-[#000066] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Check-In Desk</span>
            </button>
          </div>
        </div>
      </header>

      {!unlocked ? (
        <main className="flex-1 flex items-center justify-center p-4">
          <form
            onSubmit={handleUnlock}
            className="w-full max-w-sm rounded-3xl liquid-glass p-7 text-center space-y-4 shadow-sm"
          >
            <div className="w-12 h-12 rounded-2xl mx-auto bg-[#D4AF37]/15 flex items-center justify-center text-[#000044]">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-[#000044]">Host / Admin Only</h2>
              <p className="text-xs text-slate-500">
                Enter the Alumni Desk PIN to view live check-ins, structured pre-reg details, scan passes, and export Excel.
              </p>
            </div>
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setPinErr('');
              }}
              placeholder="Enter PIN (2027)"
              className="w-full px-4 py-3 rounded-xl bg-[#F0F8FF] text-center text-sm font-medium tracking-widest text-[#000044] focus:outline-none focus:ring-2 focus:ring-[#000044]"
              autoFocus
            />
            {pinErr && <p className="text-xs font-medium text-rose-600">{pinErr}</p>}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#000044] hover:bg-[#000066] text-white text-xs font-semibold cursor-pointer"
            >
              Unlock Dashboard
            </button>
          </form>
        </main>
      ) : (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6">
          {/* Primary Navigation Tabs inside Host Desk */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex gap-1.5 bg-[#E1EEF9] p-1.5 rounded-2xl">
              <button
                type="button"
                onClick={() => setTab('checkedin')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  tab === 'checkedin' ? 'bg-white text-[#000044] shadow-2xs' : 'text-slate-600 hover:text-[#000044]'
                }`}
              >
                Live Check-Ins ({checkins.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('prereg_details')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  tab === 'prereg_details' ? 'bg-white text-[#000044] shadow-2xs' : 'text-slate-600 hover:text-[#000044]'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#000044]" />
                <span>Pre-Reg Data Details ({PREREGISTERED_ALUMNI.length})</span>
              </button>
            </div>
          </div>

          {tab === 'checkedin' ? (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-2xl p-4 liquid-glass">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500 flex items-center justify-between">
                    <span>Checked-In</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-semibold text-[#000044] mt-2">{stats.checkedIn}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">of {stats.totalPreReg} invited</div>
                </div>

                <div className="rounded-2xl p-4 liquid-glass">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500 flex items-center justify-between">
                    <span>Total Lunch Plates</span>
                    <Users className="w-4 h-4 text-[#000044]" />
                  </div>
                  <div className="text-2xl font-semibold text-[#000044] mt-2">{stats.headcount}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Includes {stats.spouses} spouses</div>
                </div>

                <div className="rounded-2xl p-4 liquid-glass">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500 flex items-center justify-between">
                    <span>Platinum Tier</span>
                    <Crown className="w-4 h-4 text-slate-700" />
                  </div>
                  <div className="text-2xl font-semibold text-[#000044] mt-2">{stats.platChecked}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{stats.platMaster} in master list</div>
                </div>

                <div className="rounded-2xl p-4 liquid-glass">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#000044] flex items-center justify-between">
                    <span>Gold Tier</span>
                    <Award className="w-4 h-4 text-[#C6972C]" />
                  </div>
                  <div className="text-2xl font-semibold text-[#000044] mt-2">{stats.goldChecked}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{stats.goldMaster} in master list</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="rounded-2xl p-5 liquid-glass space-y-3">
                  <h2 className="text-sm font-semibold text-[#000044]">
                    Course Breakdown (Checked-In)
                  </h2>
                  {courseBreakdown.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">No check-ins yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {courseBreakdown.map((item) => {
                        const total = checkins.length || 1;
                        const pct = Math.round((item.count / total) * 100);
                        return (
                          <div key={item.label} className="space-y-1">
                            <div className="flex justify-between text-xs font-medium">
                              <span>{item.label}</span>
                              <span className="text-slate-500">{item.count} ({pct}%)</span>
                            </div>
                            <div className="h-2 rounded-full bg-[#F0F8FF] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#000044] to-[#C6972C]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-2 rounded-2xl p-5 liquid-glass space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name, mobile, course, or pass ID..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F0F8FF] text-xs text-[#000044] focus:outline-none focus:ring-1 focus:ring-[#000044]"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {['All', 'Platinum', 'Gold'].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTierFilter(t)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                            tierFilter === t
                              ? 'bg-[#000044] text-white'
                              : 'bg-[#F0F8FF] text-slate-600'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
                    {displayedRows.length === 0 ? (
                      <p className="text-xs text-slate-400 py-8 text-center">
                        No checked-in alumni yet.
                      </p>
                    ) : (
                      displayedRows.map((r) => (
                        <div key={r.id || r.passCode} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <div className="font-semibold text-[#000044] flex items-center gap-2">
                              <span className="truncate">{r.name}</span>
                              <span className="font-mono text-[10px] text-slate-400 shrink-0">{r.passCode}</span>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {r.course}
                              {r.phone ? ` • ${r.phone}` : ''}
                              {r.bringingSpouse ? ` • Spouse: ${r.spouseName || 'Yes'}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                                r.category === 'Platinum'
                                  ? 'bg-[#000044] text-white'
                                  : 'bg-[#D4AF37] text-black'
                              }`}
                            >
                              {r.category}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteRow(r)}
                              title="Delete check-in"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Structured & Organized Pre-Reg Data Details Page */
            <div className="space-y-6">
              {/* Pre-Reg Summary KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
                <div className="rounded-2xl p-4 liquid-glass">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Total Master Roster
                  </div>
                  <div className="text-2xl font-semibold text-[#000044] mt-1.5">{preRegStats.total}</div>
                  <div className="text-[11px] text-slate-400">Across 5 course sheets</div>
                </div>
                <div className="rounded-2xl p-4 liquid-glass">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Platinum Invitees
                  </div>
                  <div className="text-2xl font-semibold text-[#000044] mt-1.5">{preRegStats.platinum}</div>
                  <div className="text-[11px] text-slate-400">VIP Tier</div>
                </div>
                <div className="rounded-2xl p-4 liquid-glass">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#000044]">
                    Gold Invitees
                  </div>
                  <div className="text-2xl font-semibold text-[#000044] mt-1.5">{preRegStats.gold}</div>
                  <div className="text-[11px] text-slate-400">Honored Alumni</div>
                </div>
                <div className="rounded-2xl p-4 liquid-glass">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#000044] flex items-center justify-between">
                    <span>With Email ID</span>
                    <Mail className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-2xl font-semibold text-[#000044] mt-1.5">{preRegStats.withEmail}</div>
                  <div className="text-[11px] text-slate-400">Ready for mail merge</div>
                </div>
                <div className="rounded-2xl p-4 liquid-glass col-span-2 lg:col-span-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 flex items-center justify-between">
                    <span>Missing/Short No.</span>
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-2xl font-semibold text-amber-700 mt-1.5">{preRegStats.missingPhone}</div>
                  <div className="text-[11px] text-slate-400">Use Name lookup at gate</div>
                </div>
              </div>

              {/* Course / Sheet Breakdown Matrix */}
              <div className="rounded-2xl liquid-glass p-5 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-[#000044]">
                      Course-Wise Pre-Registration Matrix
                    </h2>
                    <p className="text-xs text-slate-500">
                      Click any course card below to filter the detailed directory
                    </p>
                  </div>
                  {courseFilter !== 'All' && (
                    <button
                      type="button"
                      onClick={() => setCourseFilter('All')}
                      className="text-xs font-semibold text-[#000044] hover:underline cursor-pointer"
                    >
                      Show All Courses
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {preRegSheetSummary.map((g) => {
                    const active = courseFilter === g.sheet;
                    return (
                      <button
                        key={g.sheet}
                        type="button"
                        onClick={() => setCourseFilter(active ? 'All' : g.sheet)}
                        className={`text-left rounded-2xl p-3.5 transition-all cursor-pointer ${
                          active
                            ? 'bg-[#000044] text-white shadow-md'
                            : 'bg-[#F0F8FF] hover:bg-[#E1EEF9] text-[#000044]'
                        }`}
                      >
                        <div className={`text-[11px] font-semibold truncate ${active ? 'text-[#D4AF37]' : 'text-[#000044]'}`}>
                          {g.sheet}
                        </div>
                        <div className="text-xl font-semibold mt-1">{g.total}</div>
                        <div className={`text-[11px] mt-1 flex items-center justify-between ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                          <span>Plat: {g.platinum}</span>
                          <span>Gold: {g.gold}</span>
                        </div>
                        <div className={`text-[10px] mt-0.5 ${active ? 'text-slate-400' : 'text-slate-400'}`}>
                          Emails: {g.withEmail} · No/Short Ph: {g.missingPhone}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Organized Detailed Pre-Reg Table */}
              <div className="rounded-2xl liquid-glass p-5 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter by name, phone, email, course, pass ID, or status note..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F0F8FF] text-xs text-[#000044] focus:outline-none focus:ring-1 focus:ring-[#000044]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {['All', 'Platinum', 'Gold'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTierFilter(t)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                          tierFilter === t
                            ? 'bg-[#000044] text-white'
                            : 'bg-[#F0F8FF] text-slate-600'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-[11px] text-slate-500">
                  Showing <strong className="text-[#000044]">{displayedRows.length}</strong> of {PREREGISTERED_ALUMNI.length} pre-registered alumni
                  {courseFilter !== 'All' ? ` in ${courseFilter}` : ''}
                </div>

                <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-[#F0F8FF] text-[10px] uppercase tracking-wider text-slate-600">
                      <tr>
                        <th className="py-2.5 px-3 rounded-l-lg">Pass ID</th>
                        <th className="py-2.5 px-3">Alumni Name</th>
                        <th className="py-2.5 px-3">Course</th>
                        <th className="py-2.5 px-3">Batch</th>
                        <th className="py-2.5 px-3">Tier</th>
                        <th className="py-2.5 px-3">Mobile</th>
                        <th className="py-2.5 px-3">Email</th>
                        <th className="py-2.5 px-3 rounded-r-lg">Faculty Status Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {displayedRows.map((r) => (
                        <tr key={r.id} className="hover:bg-[#F5FAFF]">
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {r.passCode}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#000044] whitespace-nowrap">
                            {r.name}
                          </td>
                          <td className="py-2.5 px-3 text-[#000044] font-medium whitespace-nowrap">
                            {r.course}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            {r.batch || <span className="text-slate-300">—</span>}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                                r.category === 'Platinum'
                                  ? 'bg-[#000044] text-white'
                                  : 'bg-[#D4AF37] text-black'
                              }`}
                            >
                              {r.category}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                            {r.phone || r.rawPhone || <span className="text-amber-600">Missing</span>}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 max-w-[200px] truncate">
                            {r.email || <span className="text-slate-300">—</span>}
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 max-w-[240px] truncate" title={r.status}>
                            {r.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      {/* Entrance Registration QR Standee Modal */}
      {showStandeeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowStandeeModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#F0F8FF] p-6 space-y-5 text-center shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#000044] font-semibold">
                Registration QR Standee
              </span>
              <button
                type="button"
                onClick={() => setShowStandeeModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-[#000044] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <h3 className="font-display text-2xl text-[#000044]">Mega Alumni Carnival 2027</h3>
              <p className="text-xs text-slate-500">Scan at entrance to check in &amp; claim VIP pass</p>
            </div>

            <div ref={standeeRef} className="inline-block bg-white p-4 rounded-2xl shadow-md">
              <QRCodeSVG value={publicUrl} size={200} level="H" />
            </div>

            <div className="text-[11px] font-mono text-slate-500 break-all">{publicUrl}</div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-white hover:bg-[#E1EEF9] text-xs font-medium text-[#000044] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadStandee}
                className="flex-1 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#C6972C] text-xs font-semibold text-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gate & Lunch QR Pass Scanner Modal */}
      {showScannerModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowScannerModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#F0F8FF] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#000044] font-semibold">
                Gate &amp; Lunch QR Scanner
              </span>
              <button
                type="button"
                onClick={() => setShowScannerModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-[#000044] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div id="alumni-qr-reader" className="w-full rounded-2xl overflow-hidden bg-black min-h-[220px]" />

            {scanError && <p className="text-xs text-rose-600 text-center">{scanError}</p>}

            {scanResult && (
              <div className="rounded-2xl liquid-glass p-4 space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#000044]">{scanResult.name}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                      scanResult.category === 'Platinum' ? 'bg-[#000044] text-white' : 'bg-[#D4AF37] text-black'
                    }`}
                  >
                    {scanResult.category}
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  {scanResult.course} · Pass {scanResult.passCode} · {scanResult.spouse}
                </div>
              </div>
            )}

            <form onSubmit={handleManualVerifyPass} className="flex gap-2">
              <input
                type="text"
                value={manualPassCode}
                onChange={(e) => {
                  setManualPassCode(e.target.value);
                  setScanError('');
                }}
                placeholder="Or enter Pass ID (e.g. IMS-PLT-001)"
                className="flex-1 px-3 py-2 rounded-xl bg-white text-xs text-[#000044] focus:outline-none focus:ring-1 focus:ring-[#000044]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#D4AF37] text-black text-xs font-semibold cursor-pointer"
              >
                Check
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
