import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { RefreshCw, Share2, Check, Crown, Award } from 'lucide-react';

export default function AlumniPassCard({ record, onShuffleGreeting, onEditDetails }) {
  const isPlatinum = record.category === 'Platinum';
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 6,
      ry: (x - 0.5) * 8,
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
    const text = `Checked in at IMS Ghaziabad Mega Alumni Carnival 2027! ${window.location.origin}`;
    if (navigator.share) {
      navigator.share({ title: 'Mega Alumni Carnival 2027', text, url: window.location.origin }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 relative">
      {/* Personal Host Note */}
      <div className="text-center space-y-2 px-2 animate-greeting-slide">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#000044] font-semibold">
          Welcome Back, {record.name.split(' ')[0]}
        </p>
        <div className="flex items-center justify-center gap-2">
          <p className="font-display italic text-lg sm:text-xl text-[#000044] leading-relaxed">
            &ldquo;{record.greeting}&rdquo;
          </p>
          {onShuffleGreeting && (
            <button
              type="button"
              onClick={onShuffleGreeting}
              title="New welcome note"
              className="p-1.5 rounded-full text-slate-500 hover:text-[#000044] cursor-pointer transition-colors shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Authentic Die-Cut Liquid Glass VIP Pass */}
      <div className="relative">
        <div
          className={`pointer-events-none absolute -inset-3 rounded-[2rem] blur-2xl animate-impact-glow ${
            isPlatinum ? 'bg-[#000044]/15' : 'bg-[#D4AF37]/20'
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
            className={`relative overflow-hidden rounded-3xl backdrop-blur-xl shadow-2xl ${
              isPlatinum
                ? 'bg-gradient-to-br from-white/95 via-[#E8EFF8]/90 to-[#D3DFEE]/85'
                : 'bg-gradient-to-br from-[#FFFDF7]/95 via-[#FBF0D3]/90 to-[#F3DFAD]/85'
            }`}
          >
            {/* Shimmer Overlay (separate layer so it never overrides card background) */}
            <div
              className={`pointer-events-none absolute inset-0 ${
                isPlatinum ? 'platinum-shimmer' : 'gold-shimmer'
              }`}
            />

            {/* One-Time Metallic Light Sweep */}
            <div
              className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 animate-light-sweep ${
                isPlatinum
                  ? 'bg-gradient-to-r from-transparent via-white/50 to-transparent'
                  : 'bg-gradient-to-r from-transparent via-[#D4AF37]/30 to-transparent'
              }`}
            />

            {/* Dynamic Specular Sheen */}
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: tilt.active ? 1 : 0,
                background: isPlatinum
                  ? `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.65), transparent 55%)`
                  : `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(212,175,55,0.28), transparent 55%)`
              }}
            />

            {/* Top Foil Band + Lanyard Slot */}
            <div
              className={`relative h-2 w-full ${
                isPlatinum
                  ? 'bg-gradient-to-r from-[#000044] via-[#1D4ED8] to-[#000044]'
                  : 'bg-gradient-to-r from-[#8A661A] via-[#D4AF37] to-[#8A661A]'
              }`}
            />
            <div className="relative flex justify-center pt-3">
              <div className="w-14 h-2 rounded-full bg-[#000044]/15 shadow-inner" title="Lanyard Slot" />
            </div>

            {/* Upper Ticket Body */}
            <div className="relative px-6 sm:px-8 pt-3 pb-6 space-y-5">
              {/* Pass Masthead */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-xs">
                    <img src="/logos/ims-ucc.png" alt="IMS" className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <div className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#000044]/75">
                      IMS Ghaziabad · Official Entry Pass
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-normal text-[#000044]">
                      Mega Alumni Carnival <span className="text-[#9A6F10]">2027</span>
                    </h3>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest shrink-0 ${
                    isPlatinum ? 'bg-[#000044] text-white' : 'bg-[#D4AF37] text-[#000044]'
                  }`}
                >
                  {isPlatinum ? <Crown className="w-3 h-3 text-slate-200" /> : <Award className="w-3 h-3" />}
                  <span>{record.category}</span>
                </span>
              </div>

              {/* Attendee Details Grid (High-Contrast Royal Blue #000044) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                <div className="col-span-2">
                  <div className="text-[9px] uppercase tracking-[0.2em] text-slate-600 font-semibold">
                    Guest Name
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-[#000044] mt-0.5 truncate">
                    {record.name}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-[0.2em] text-slate-600 font-semibold">
                    Course / Batch
                  </div>
                  <div className="text-xs font-bold text-[#000044] mt-1">
                    {record.course}{record.batchYear ? ` · ${record.batchYear}` : ''}
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-[0.2em] text-slate-600 font-semibold">
                    Gate Status
                  </div>
                  <div className="text-xs font-bold text-emerald-700 mt-1 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>Checked In</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs pt-1">
                <div className="col-span-2">
                  <div className="text-[9px] uppercase tracking-[0.2em] text-slate-600 font-semibold">
                    Date &amp; Venue
                  </div>
                  <div className="text-[#000044] font-medium mt-0.5">
                    Sun, 10 Jan 2027 · 11:00 AM · NH-9, Ghaziabad
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-[9px] uppercase tracking-[0.2em] text-slate-600 font-semibold">
                    Hospitality &amp; Guest
                  </div>
                  <div className={record.bringingSpouse ? 'text-[#8F650D] font-bold mt-0.5' : 'text-[#000044] font-medium mt-0.5'}>
                    {record.bringingSpouse
                      ? `With Spouse${record.spouseName ? `: ${record.spouseName}` : ''} · Lunch`
                      : 'Solo Entry · Followed by Lunch'}
                  </div>
                </div>
              </div>
            </div>

            {/* Perforated Ticket Tear-Off Line with Die-Cut Alice Blue Notches */}
            <div className="relative flex items-center my-1">
              <div className="w-5 h-5 rounded-full bg-[#F0F8FF] -ml-2.5 shrink-0" />
              <div className="flex-1 border-t-2 border-dashed border-[#000044]/20 mx-2" />
              <div className="w-5 h-5 rounded-full bg-[#F0F8FF] -mr-2.5 shrink-0" />
            </div>

            {/* Lower QR Stub */}
            <div className="relative px-6 sm:px-8 pt-4 pb-6 flex flex-col sm:flex-row items-center justify-between gap-5">
              <div className="space-y-1.5 text-center sm:text-left">
                <div className="text-[9px] uppercase tracking-[0.22em] text-slate-600 font-semibold">
                  Pass Serial Number
                </div>
                <div className="font-mono text-lg font-extrabold tracking-wider text-[#000044]">
                  {record.passCode}
                </div>
                <div
                  className={`text-[10px] font-bold tracking-[0.18em] uppercase animate-seal-stamp ${
                    isPlatinum ? 'text-[#000044]' : 'text-[#8F650D]'
                  }`}
                >
                  {record.bringingSpouse ? 'Admits 2 · Alumni & Spouse' : 'Admits 1 · Gate & Lunch'}
                </div>
                {record.companyRole && (
                  <div className="text-[11px] text-slate-600 pt-0.5">{record.companyRole}</div>
                )}
              </div>

              <div className="bg-white p-2.5 rounded-2xl shadow-md shrink-0">
                <QRCodeSVG value={qrPayload} size={116} level="H" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Clean Minimal Actions */}
      <div className="flex items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={handleShareInvite}
          className="px-5 py-2.5 rounded-xl bg-[#000044] hover:bg-[#000066] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Share With Batchmates</span>
        </button>
        {onEditDetails && (
          <button
            type="button"
            onClick={onEditDetails}
            className="px-5 py-2.5 rounded-xl bg-[#E1EEF9] hover:bg-[#D3E5F7] text-[#000044] text-xs font-medium cursor-pointer transition-colors"
          >
            New Check-In
          </button>
        )}
      </div>
    </div>
  );
}
