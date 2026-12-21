import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { RefreshCw, Share2, Check } from 'lucide-react';

export default function AlumniPassCard({ record, onShuffleGreeting, onEditDetails }) {
  const isPlatinum = record.category === 'Platinum';
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 8,
      ry: (x - 0.5) * 10,
      gx: Math.round(x * 100),
      gy: Math.round(y * 100),
      active: true
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  const qrPayload = JSON.stringify({
    event: 'IMS-MEGA-ALUMNI-2027',
    passCode: record.passCode,
    name: record.name,
    category: record.category,
    course: record.course,
    spouse: record.bringingSpouse ? record.spouseName || 'With Spouse' : 'Solo'
  });

  const handleShareInvite = () => {
    const text = `Checked in at IMS Ghaziabad Mega Alumni Meet 2027! ${window.location.origin}`;
    if (navigator.share) {
      navigator.share({ title: 'Mega Alumni Meet 2027', text, url: window.location.origin }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 relative">
      {/* Personal Host Note on Oatmeal White */}
      <div className="text-center space-y-2 px-2 animate-greeting-slide">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#A17615] font-semibold">
          Welcome Back, {record.name.split(' ')[0]}
        </p>
        <div className="flex items-center justify-center gap-2">
          <p className="font-display italic text-lg sm:text-xl text-[#141821] leading-relaxed">
            &ldquo;{record.greeting}&rdquo;
          </p>
          {onShuffleGreeting && (
            <button
              type="button"
              onClick={onShuffleGreeting}
              title="New welcome note"
              className="p-1.5 rounded-full text-slate-500 hover:text-[#A17615] cursor-pointer transition-colors shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Physical-Style VIP Metal Card resting on Oatmeal White */}
      <div className="relative">
        <div
          className={`pointer-events-none absolute -inset-3 rounded-[2rem] blur-2xl animate-impact-glow ${
            isPlatinum ? 'bg-[#1D4ED8]/15' : 'bg-[#D4AF37]/20'
          }`}
        />

        <div className="animate-impact-slam">
          <div
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{
              transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: tilt.active ? 'transform 0.08s ease-out' : 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
            className={`relative overflow-hidden rounded-3xl p-7 sm:p-9 shadow-2xl ${
              isPlatinum
                ? 'bg-gradient-to-br from-[#1B1E28] via-[#11131A] to-[#08090D] platinum-shimmer'
                : 'bg-gradient-to-br from-[#1C170D] via-[#120F08] to-[#090704] gold-shimmer'
            }`}
          >
            {/* One-Time Metallic Light Sweep */}
            <div
              className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 animate-light-sweep ${
                isPlatinum
                  ? 'bg-gradient-to-r from-transparent via-slate-200/20 to-transparent'
                  : 'bg-gradient-to-r from-transparent via-[#D4AF37]/25 to-transparent'
              }`}
            />

            {/* Dynamic Specular Depth Sheen */}
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: tilt.active ? 1 : 0,
                background: isPlatinum
                  ? `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(226,232,240,0.14), transparent 55%)`
                  : `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(212,175,55,0.16), transparent 55%)`
              }}
            />

            {/* Top Metallic Foil Ribbon */}
            <div
              className={`absolute top-0 inset-x-0 h-1.5 ${
                isPlatinum
                  ? 'bg-gradient-to-r from-slate-400 via-white to-slate-400'
                  : 'bg-gradient-to-r from-[#8A661A] via-[#D4AF37] to-[#F3E5AB]'
              }`}
            />

            <div className="flex items-center justify-between gap-4 pb-6">
              <div>
                <div
                  className={`text-[10px] font-bold uppercase tracking-[0.24em] ${
                    isPlatinum ? 'text-slate-300' : 'text-[#D4AF37]'
                  }`}
                >
                  {isPlatinum ? 'Platinum Invitee Pass' : 'Gold Invitee Pass'}
                </div>
                <h3 className="font-display text-2xl font-normal text-white mt-0.5">
                  Mega Alumni Meet <span className="text-[#D4AF37]">2027</span>
                </h3>
              </div>

              <span
                className={`px-3.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest ${
                  isPlatinum ? 'bg-slate-200 text-black' : 'bg-[#D4AF37] text-black'
                }`}
              >
                {record.category}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 py-4">
              <div className="space-y-4 text-center sm:text-left flex-1">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-medium">
                    Honored Alumni
                  </div>
                  <div className="text-2xl sm:text-3xl font-semibold text-white mt-0.5">
                    {record.name}
                  </div>
                  <div className="text-xs mt-1 text-slate-300">
                    <span className="text-[#60A5FA] font-semibold">{record.course}</span>
                    {record.batchYear ? ` · Batch ${record.batchYear}` : ''}
                    {record.companyRole ? ` · ${record.companyRole}` : ''}
                  </div>
                </div>

                {record.bringingSpouse && (
                  <div className="text-xs text-[#E5C158] font-medium">
                    Accompanied by Spouse{record.spouseName ? `: ${record.spouseName}` : ''}
                  </div>
                )}

                <div className="flex items-center justify-center sm:justify-start gap-6 pt-1 text-xs">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">Pass No.</div>
                    <div className="font-mono font-bold text-white">{record.passCode}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">Entry</div>
                    <div className="font-semibold text-emerald-400 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Confirmed</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center shrink-0">
                <div className="bg-white p-3 rounded-2xl shadow-xl">
                  <QRCodeSVG value={qrPayload} size={136} level="H" />
                </div>
                <div
                  className={`mt-3 text-[9px] font-medium tracking-[0.22em] uppercase animate-seal-stamp ${
                    isPlatinum ? 'text-slate-300' : 'text-[#D4AF37]'
                  }`}
                >
                  {record.bringingSpouse ? 'Admits 2 · Alumni & Spouse' : 'Admits 1 · Gate & Lunch'}
                </div>
              </div>
            </div>

            <div className="pt-5 mt-2 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>Sun, 10 Jan 2027 · 11:00 AM Onwards (Followed by Lunch)</span>
              <span className="text-[#60A5FA] font-medium">IMS Ghaziabad, NH-9</span>
            </div>
          </div>
        </div>
      </div>

      {/* Clean Minimal Actions on Oatmeal White */}
      <div className="flex items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={handleShareInvite}
          className="px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#C6972C] text-black text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Share With Batchmates</span>
        </button>
        {onEditDetails && (
          <button
            type="button"
            onClick={onEditDetails}
            className="px-5 py-2.5 rounded-xl bg-[#EAE5DA] hover:bg-[#DFD9CC] text-[#141821] text-xs font-medium cursor-pointer transition-colors"
          >
            New Check-In
          </button>
        )}
      </div>
    </div>
  );
}
