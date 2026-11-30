'use client';

import React from 'react';
import { SubpageHeader } from '@/components/SubpageHeader';
import { PhoneCall, ExternalLink } from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';

export default function AntiRaggingPage() {
  return (
    <div className="min-h-screen bg-transparent text-slate-900 pb-28 sm:pb-24">
      <SubpageHeader title="Anti-Ragging" />

      <main className="mx-auto max-w-md px-3.5 pt-4 space-y-3.5">
        {/* 1. Creative Anti-Ragging Poster Card */}
        <section className="rounded-3xl bg-white border-4 border-rose-600 px-5 py-6 shadow-md text-center select-none relative overflow-hidden">
          <div className="space-y-1">
            <div className="text-2xl sm:text-3xl font-black tracking-tight text-slate-950 uppercase leading-none">
              YOU ARE A
            </div>

            {/* F [OO Eyes] L */}
            <div className="flex items-center justify-center gap-1 py-1">
              <span className="text-5xl sm:text-6xl font-black text-rose-600 leading-none tracking-tighter">
                F
              </span>
              {/* Creative Cartoon Eyes SVG for OO */}
              <svg
                viewBox="0 0 110 56"
                className="h-12 sm:h-14 w-auto shrink-0"
                aria-label="OO"
              >
                {/* Left eye */}
                <path d="M10 10 Q28 2 46 10" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
                <ellipse cx="28" cy="30" rx="20" ry="22" fill="#ffffff" stroke="#0f172a" strokeWidth="3.5" />
                <circle cx="33" cy="31" r="10" fill="#0d9488" />
                <circle cx="34" cy="32" r="5.5" fill="#020617" />
                <circle cx="31" cy="28" r="2.2" fill="#ffffff" />

                {/* Right eye */}
                <path d="M64 10 Q82 2 100 10" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
                <ellipse cx="82" cy="30" rx="20" ry="22" fill="#ffffff" stroke="#0f172a" strokeWidth="3.5" />
                <circle cx="77" cy="31" r="10" fill="#0d9488" />
                <circle cx="76" cy="32" r="5.5" fill="#020617" />
                <circle cx="73" cy="28" r="2.2" fill="#ffffff" />
              </svg>
              <span className="text-5xl sm:text-6xl font-black text-rose-600 leading-none tracking-tighter">
                L
              </span>
            </div>

            <div className="text-lg sm:text-xl font-black tracking-tight text-slate-950 uppercase leading-tight">
              IF YOU THINK
              <br />
              RAGGING IS
            </div>

            {/* C [OO Handcuffs] L */}
            <div className="flex items-center justify-center gap-1 pt-1">
              <span className="text-5xl sm:text-6xl font-black text-rose-600 leading-none tracking-tighter">
                C
              </span>
              {/* Creative Handcuffs SVG for OO */}
              <svg
                viewBox="0 0 130 62"
                className="h-12 sm:h-14 w-auto shrink-0"
                aria-label="Handcuffs OO"
              >
                {/* Chain links */}
                <ellipse cx="57" cy="27" rx="5" ry="3" fill="none" stroke="#475569" strokeWidth="2.5" />
                <ellipse cx="65" cy="29" rx="5" ry="3" fill="none" stroke="#475569" strokeWidth="2.5" />
                <ellipse cx="73" cy="31" rx="5" ry="3" fill="none" stroke="#475569" strokeWidth="2.5" />

                {/* Left cuff */}
                <circle cx="30" cy="31" r="20" fill="none" stroke="#334155" strokeWidth="6" />
                <circle cx="30" cy="31" r="20" fill="none" stroke="#94a3b8" strokeWidth="2" />
                <rect x="44" y="21" width="10" height="12" rx="3" fill="#475569" />

                {/* Right cuff */}
                <circle cx="100" cy="33" r="20" fill="none" stroke="#334155" strokeWidth="6" />
                <circle cx="100" cy="33" r="20" fill="none" stroke="#94a3b8" strokeWidth="2" />
                <rect x="76" y="25" width="10" height="12" rx="3" fill="#475569" />
              </svg>
              <span className="text-5xl sm:text-6xl font-black text-rose-600 leading-none tracking-tighter">
                L
              </span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-center gap-2 text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
            <span>Zero Tolerance</span>
            <span>•</span>
            <span className="text-[#0a2558]">Ragging Is A Crime</span>
          </div>
        </section>

        {/* 2. Important Emergency Numbers */}
        <section className="rounded-3xl bg-white border border-slate-200/90 p-3.5 shadow-xs space-y-2.5">
          <a
            href="tel:18001805522"
            className="w-full flex items-center justify-between gap-3 rounded-2xl bg-rose-600 hover:bg-rose-700 px-4 py-3 text-white shadow-xs active:scale-98 transition"
          >
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-100">
                24x7 National Anti-Ragging Helpline
              </div>
              <div className="text-base sm:text-lg font-black tracking-tight">
                1800-180-5522
              </div>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 shrink-0">
              <PhoneCall className="h-4.5 w-4.5" />
            </div>
          </a>

          <div className="grid grid-cols-2 gap-2">
            <a
              href="tel:112"
              className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:border-rose-200 py-2 px-3 text-center transition active:scale-95"
            >
              <div className="text-[10px] font-semibold text-slate-500">Police Helpline</div>
              <div className="text-xs font-black text-rose-600">112</div>
            </a>
            <a
              href="tel:1091"
              className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:border-rose-200 py-2 px-3 text-center transition active:scale-95"
            >
              <div className="text-[10px] font-semibold text-slate-500">Women Helpline</div>
              <div className="text-xs font-black text-rose-600">1091</div>
            </a>
          </div>
        </section>

        {/* 3. Important Link */}
        <a
          href="https://antiragging.in"
          target="_blank"
          rel="noreferrer"
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#0a2558] hover:bg-[#071b40] py-3 px-4 text-xs font-bold text-white shadow-xs transition active:scale-98"
        >
          <ExternalLink className="h-4 w-4 text-[#fde047]" />
          <span>UGC Anti-Ragging Affidavit (antiragging.in)</span>
        </a>
      </main>

      <BottomNav />
    </div>
  );
}
