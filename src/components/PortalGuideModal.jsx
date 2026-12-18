import React, { useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  Crown,
  Users,
  QrCode,
  Lock,
  ScanLine,
  Download,
  Trash2
} from 'lucide-react';

const GUIDE_STEPS = [
  {
    id: 'checkin',
    tag: '01 · Main Check-In Desk',
    title: 'Pre-Registered & Walk-In Check-In',
    icon: Search,
    accent: 'text-[#3B82F6]',
    summary:
      'Designed for fast gate entry on event day with zero manual tier selection.',
    items: [
      {
        label: 'Pre-Registered Check-In Tab',
        desc: 'Searches all 273 confirmed alumni (BBA, MIB, BCA, Bio, BAJMC) by 10-digit mobile number or full name (with masked phone numbers).'
      },
      {
        label: 'Already Checked In → View Pass',
        desc: 'If an alumnus re-enters their mobile number later (e.g., at the Lunch Counter), their saved VIP Pass reopens in 1 tap.'
      },
      {
        label: 'Walk-In / New Entry Tab',
        desc: 'For unregistered invitees. Automatically assigns Platinum (Batch ≤ 2015) or Gold (Batch ≥ 2016) based on Passing Year.'
      },
      {
        label: 'Attending with Spouse? Toggle',
        desc: 'Captures spouse attendance & name so the Gate Pass and Lunch Plate count reflect both guests.'
      }
    ]
  },
  {
    id: 'pass',
    tag: '02 · VIP Gate & Lunch Pass',
    title: 'Category-Distinct Platinum & Gold Passes',
    icon: Crown,
    accent: 'text-[#D4AF37]',
    summary:
      'Each alumnus receives a tailored digital pass immediately upon check-in.',
    items: [
      {
        label: 'Platinum vs Gold Pass Design',
        desc: 'Platinum invitees receive an Obsidian & Silver shimmer pass; Gold invitees receive an Obsidian & Metallic Gold (#D4AF37) pass.'
      },
      {
        label: 'Personalized Alumni Greeting',
        desc: 'Displays a thoughtful/witty welcome note tailored to their tier (with a refresh icon to cycle notes).'
      },
      {
        label: 'Level-H QR & Admits Label',
        desc: 'High-error-correction QR code paired with "ADMITS 2 · ALUMNI & SPOUSE" or "ADMITS 1 · GATE & LUNCH".'
      },
      {
        label: 'Share With Batchmates / New Check-In',
        desc: 'Lets alumni share the portal link with classmates or return to the desk for another entry.'
      }
    ]
  },
  {
    id: 'batchmates',
    tag: '03 · Batchmates Wall (#batchmates)',
    title: 'Privacy-Safe "On Campus Today" Directory',
    icon: Users,
    accent: 'text-[#3B82F6]',
    summary:
      'Helps alumni spot classmates from their course and batch while keeping contact details private.',
    items: [
      {
        label: 'On Campus Today Preview',
        desc: 'Appears right under the VIP Pass showing recent arrivals from the same course.'
      },
      {
        label: 'View All Batchmates → (#batchmates)',
        desc: 'Dedicated directory filterable by Course (BBA, MIB, BCA, Bio, BAJMC) and Name/Batch search.'
      },
      {
        label: 'Strict Privacy Protection',
        desc: 'Displays only Name, Course, Batch Year, Organization, and Tier — mobile numbers and emails are never shown publicly.'
      }
    ]
  },
  {
    id: 'qrstandee',
    tag: '04 · Entrance QR Standee',
    title: 'QR Standee Button (Main Page & Host Desk)',
    icon: QrCode,
    accent: 'text-[#D4AF37]',
    summary:
      'Generates a ready-to-print Level-H QR code for campus welcome gates and registration tables.',
    items: [
      {
        label: 'QR Standee (Top-Right)',
        desc: 'Opens the high-contrast scannable QR code linking directly to this check-in portal.'
      },
      {
        label: 'Print / Download HD PNG',
        desc: 'Allows staff to print directly or download a 1200×1560 branded standee image from the Host Desk.'
      }
    ]
  },
  {
    id: 'admin',
    tag: '05 · Host / Admin Desk (#admin)',
    title: 'PIN-Protected Control Room & Excel Export',
    icon: Lock,
    accent: 'text-[#D4AF37]',
    summary:
      'Restricted to event organizers (PIN: 2027 / 9667 / 1990) for live monitoring and gate operations.',
    items: [
      {
        label: 'Live KPIs & Total Lunch Plates',
        desc: 'Tracks Checked-In count, Total Lunch Plates (Alumni + Spouses), Platinum vs Gold split, and Course breakdown.'
      },
      {
        label: 'Scan Pass Button',
        desc: 'Opens the live camera QR scanner (or Pass ID lookup) for volunteers to verify passes at the Welcome Desk & Lunch Counter.',
        icon: ScanLine
      },
      {
        label: 'Export Excel Button',
        desc: 'Host-only download of a 2-sheet Excel workbook (Checked_In_Alumni + Master_Invitees_273).',
        icon: Download
      },
      {
        label: 'Delete Row & Clear All',
        desc: 'Trash icon on each checked-in entry (and Clear All in header) to remove test or duplicate records before event day.',
        icon: Trash2
      }
    ]
  }
];

export default function PortalGuideModal({ isOpen, onClose }) {
  const [stepIdx, setStepIdx] = useState(0);

  if (!isOpen) return null;

  const step = GUIDE_STEPS[stepIdx];
  const Icon = step.icon;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-3xl bg-[#0A0A0E] p-6 sm:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#3B82F6]">
              IMS Ghaziabad · Faculty &amp; Director Walkthrough
            </div>
            <h2 className="font-display text-2xl text-white mt-0.5">
              Portal Functions &amp; Button Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Pills */}
        <div className="flex flex-wrap gap-1.5">
          {GUIDE_STEPS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIdx(i)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-medium cursor-pointer transition-colors ${
                i === stepIdx
                  ? 'bg-[#D4AF37] text-black'
                  : 'bg-black text-slate-400 hover:text-white'
              }`}
            >
              {s.tag}
            </button>
          ))}
        </div>

        {/* Active Step Card */}
        <div className="rounded-2xl bg-black p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#0D0D14] flex items-center justify-center shrink-0">
              <Icon className={`w-5 h-5 ${step.accent}`} />
            </div>
            <div>
              <div className={`text-[10px] uppercase tracking-[0.2em] font-medium ${step.accent}`}>
                {step.tag}
              </div>
              <h3 className="text-base font-semibold text-white mt-0.5">{step.title}</h3>
              <p className="text-xs text-slate-400 mt-1">{step.summary}</p>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-white/[0.06]">
            {step.items.map((item) => (
              <div key={item.label} className="rounded-xl bg-[#09090D] p-3.5 space-y-1">
                <div className="text-xs font-semibold text-white">{item.label}</div>
                <div className="text-xs text-slate-400 leading-relaxed">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-30 text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          <span className="text-[11px] text-slate-500">
            {stepIdx + 1} of {GUIDE_STEPS.length}
          </span>

          {stepIdx < GUIDE_STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(GUIDE_STEPS.length - 1, i + 1))}
              className="px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-xs font-semibold text-black flex items-center gap-1.5 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
