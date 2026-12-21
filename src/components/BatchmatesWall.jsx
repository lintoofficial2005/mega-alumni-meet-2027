import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Users, Search, Crown, Award } from 'lucide-react';
import { getPublicBatchmates } from '../db/alumniDb';

export default function BatchmatesWall({
  highlightCourse = '',
  highlightBatch = '',
  onBack
}) {
  const [list, setList] = useState([]);
  const [courseFilter, setCourseFilter] = useState(highlightCourse || 'All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    getPublicBatchmates().then(setList);
  }, []);

  const courses = useMemo(() => {
    const set = new Set(['All']);
    list.forEach((r) => {
      if (r.course) set.add(r.course);
    });
    return Array.from(set);
  }, [list]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((r) => {
      if (courseFilter !== 'All' && r.course !== courseFilter) return false;
      if (!q) return true;
      return (
        (r.name || '').toLowerCase().includes(q) ||
        (r.batchYear || '').includes(q) ||
        (r.companyRole || '').toLowerCase().includes(q)
      );
    });
  }, [list, courseFilter, search]);

  return (
    <div className="min-h-screen bg-[#F0F8FF] text-[#000044] flex flex-col">
      <header className="bg-[#F0F8FF]/95 backdrop-blur-md px-4 sm:px-8 py-4 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#000044]">
              IMS Ghaziabad · On Campus Today
            </div>
            <h1 className="font-display text-2xl font-normal text-[#000044]">
              Checked-In <span className="text-[#000044]">Batchmates</span>
            </h1>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-xl bg-[#E1EEF9] hover:bg-[#D3E5F7] text-xs font-medium text-[#000044] flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {courses.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCourseFilter(c)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                  courseFilter === c
                    ? 'bg-[#000044] text-white'
                    : 'bg-white text-slate-600 hover:text-[#000044]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, batch, company..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white text-xs text-[#000044] focus:outline-none focus:ring-1 focus:ring-[#000044] shadow-2xs"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl liquid-glass p-12 text-center space-y-2 shadow-xs">
            <Users className="w-7 h-7 text-slate-400 mx-auto" />
            <p className="text-sm text-slate-500">
              No checked-in alumni match this filter yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filtered.map((r) => {
              const sameBatch = highlightBatch && r.batchYear === highlightBatch;
              return (
                <div
                  key={r.id || r.passCode}
                  className="rounded-2xl liquid-glass p-4 flex items-center justify-between gap-3 shadow-2xs"
                >
                  <div>
                    <div className="text-sm font-medium text-[#000044] flex items-center gap-2">
                      <span>{r.name}</span>
                      {sameBatch && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#D4AF37]/20 text-[#9A6F10] font-semibold">
                          Your Batch
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      <span className="text-[#000044] font-medium">{r.course}</span>
                      {r.batchYear ? ` · Batch ${r.batchYear}` : ''}
                      {r.companyRole ? ` · ${r.companyRole}` : ''}
                    </div>
                  </div>
                  {r.category === 'Platinum' ? (
                    <Crown className="w-4 h-4 text-slate-700 shrink-0" />
                  ) : (
                    <Award className="w-4 h-4 text-[#C6972C] shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
