import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  Lock,
  Unlock,
  Download,
  ArrowLeft,
  Users,
  Crown,
  Award,
  CheckCircle2,
  Search
} from 'lucide-react';
import { PREREGISTERED_ALUMNI } from '../data/preregisteredAlumni';
import { getAllCheckins } from '../db/alumniDb';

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
  const [tab, setTab] = useState('checkedin');
  const [tierFilter, setTierFilter] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!unlocked) return;
    getAllCheckins().then(setCheckins);
  }, [unlocked]);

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
      if (!q) return true;
      return (
        (r.name || '').toLowerCase().includes(q) ||
        (r.phone || '').includes(q) ||
        (r.course || '').toLowerCase().includes(q) ||
        (r.passCode || '').toLowerCase().includes(q)
      );
    });
  }, [tab, checkins, tierFilter, search]);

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
        'Mobile': r.phone,
        'Email': r.email || '',
        'Status': r.status
      }))
    );
    XLSX.utils.book_append_sheet(wb, masterSheet, 'Master_Invitees_273');
    XLSX.writeFile(wb, 'IMS_Mega_Alumni_Meet_2027_Report.xlsx');
  };

  return (
    <div className="min-h-screen bg-black text-slate-100 flex flex-col">
      <header className="bg-[#060609]/95 backdrop-blur-md px-4 sm:px-8 py-4 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#3B82F6]">
              IMS Ghaziabad • Alumni Relations Cell
            </div>
            <h1 className="font-display text-xl font-bold text-[#D4AF37]">
              Mega Alumni Meet 2027 — Live Desk
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {unlocked && (
              <>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="px-3.5 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-black text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Excel</span>
                </button>
                <button
                  type="button"
                  onClick={handleLock}
                  className="px-3 py-2 rounded-xl bg-[#111116] hover:bg-[#191922] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Lock</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onBack}
              className="px-3.5 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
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
            className="w-full max-w-sm rounded-3xl bg-[#0A0A0E] p-7 text-center space-y-4 shadow-2xl"
          >
            <div className="w-12 h-12 rounded-2xl mx-auto bg-[#D4AF37]/15 flex items-center justify-center text-[#D4AF37]">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-white">Host / Admin Only</h2>
              <p className="text-xs text-slate-400">
                Enter the Alumni Desk PIN to view live check-ins, spouse headcount, and export Excel sheets.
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
              placeholder="Enter PIN (Demo: 2027)"
              className="w-full px-4 py-3 rounded-xl bg-black text-center text-sm font-bold tracking-widest text-white focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
              autoFocus
            />
            {pinErr && <p className="text-xs font-semibold text-rose-400">{pinErr}</p>}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-black text-xs font-extrabold cursor-pointer"
            >
              Unlock Dashboard
            </button>
          </form>
        </main>
      ) : (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6">
          {/* Borderless OLED KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl p-4 bg-[#0A0A0E]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>Checked-In</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-extrabold text-white mt-2">{stats.checkedIn}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">of {stats.totalPreReg} invited</div>
            </div>

            <div className="rounded-2xl p-4 bg-[#0A0A0E]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>Total Headcount</span>
                <Users className="w-4 h-4 text-[#D4AF37]" />
              </div>
              <div className="text-2xl font-extrabold text-[#D4AF37] mt-2">{stats.headcount}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Includes {stats.spouses} spouses</div>
            </div>

            <div className="rounded-2xl p-4 bg-[#0A0A0E]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
                <span>Platinum Tier</span>
                <Crown className="w-4 h-4 text-slate-200" />
              </div>
              <div className="text-2xl font-extrabold text-white mt-2">{stats.platChecked}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{stats.platMaster} in master list</div>
            </div>

            <div className="rounded-2xl p-4 bg-[#0A0A0E]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37] flex items-center justify-between">
                <span>Gold Tier</span>
                <Award className="w-4 h-4 text-[#D4AF37]" />
              </div>
              <div className="text-2xl font-extrabold text-[#E5C158] mt-2">{stats.goldChecked}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{stats.goldMaster} in master list</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-2xl p-5 bg-[#0A0A0E] space-y-3">
              <h2 className="text-sm font-bold text-[#3B82F6]">
                Course Breakdown ({tab === 'checkedin' ? 'Checked-In' : 'Master 273'})
              </h2>
              {courseBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No check-ins yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {courseBreakdown.map((item) => {
                    const total = (tab === 'checkedin' ? checkins.length : PREREGISTERED_ALUMNI.length) || 1;
                    const pct = Math.round((item.count / total) * 100);
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>{item.label}</span>
                          <span className="text-slate-400">{item.count} ({pct}%)</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#D4AF37]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-2 rounded-2xl p-5 bg-[#0A0A0E] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5 bg-black p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setTab('checkedin')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      tab === 'checkedin' ? 'bg-[#1D4ED8] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Checked-In ({checkins.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('master')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      tab === 'master' ? 'bg-[#1D4ED8] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Master List ({PREREGISTERED_ALUMNI.length})
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {['All', 'Platinum', 'Gold'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTierFilter(t)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        tierFilter === t
                          ? 'bg-[#D4AF37] text-black'
                          : 'bg-white/5 text-slate-300'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search alumni name, mobile, course, or pass ID..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-black text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
                />
              </div>

              <div className="divide-y divide-white/[0.06] max-h-[420px] overflow-y-auto">
                {displayedRows.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">
                    No records match your current filter.
                  </p>
                ) : (
                  displayedRows.map((r) => (
                    <div key={r.id || r.passCode} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-bold text-white flex items-center gap-2">
                          <span>{r.name}</span>
                          <span className="font-mono text-[10px] text-slate-500">{r.passCode}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {r.course}
                          {r.phone ? ` • ${r.phone}` : ''}
                          {r.bringingSpouse ? ` • Spouse: ${r.spouseName || 'Yes'}` : ''}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                          r.category === 'Platinum'
                            ? 'bg-slate-200 text-black'
                            : 'bg-[#D4AF37] text-black'
                        }`}
                      >
                        {r.category}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
