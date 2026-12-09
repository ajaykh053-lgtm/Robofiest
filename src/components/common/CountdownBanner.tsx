import { useEffect, useState } from 'react';
import { FEST_INFO } from '../../data/events';

interface CountdownState {
  phase: 'upcoming' | 'live' | 'concluded';
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  liveDayLabel: string;
}

function computeCountdown(nowMs: number): CountdownState {
  const startMs = Date.parse(FEST_INFO.startIsoIst);
  const day2StartMs = Date.parse('2026-12-10T00:00:00+05:30');
  const endMs = Date.parse(FEST_INFO.endIsoIst);

  if (nowMs < startMs) {
    const diff = Math.max(0, startMs - nowMs);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    return { phase: 'upcoming', days, hours, minutes, seconds, liveDayLabel: '' };
  }

  if (nowMs <= endMs) {
    const dayLabel = nowMs < day2StartMs ? 'Day 1 Active (December 9, 2026)' : 'Day 2 Active (December 10, 2026)';
    return { phase: 'live', days: 0, hours: 0, minutes: 0, seconds: 0, liveDayLabel: dayLabel };
  }

  return {
    phase: 'concluded',
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    liveDayLabel: '2026 Edition Concluded',
  };
}

export function CountdownBanner() {
  const [state, setState] = useState<CountdownState>(() => computeCountdown(Date.now()));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setState(computeCountdown(Date.now()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (state.phase === 'upcoming') {
    const units = [
      { label: 'Days', value: String(state.days).padStart(2, '0') },
      { label: 'Hours', value: String(state.hours).padStart(2, '0') },
      { label: 'Mins', value: String(state.minutes).padStart(2, '0') },
      { label: 'Secs', value: String(state.seconds).padStart(2, '0') },
    ];
    return (
      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-[#0E131D]/90 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Countdown to Opening Ceremony (Dec 9, 9:00 AM IST)
          </span>
          <div className="flex items-center gap-4 font-mono tabular-nums">
            {units.map((u) => (
              <div key={u.label} className="text-center">
                <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-cyan-300">
                  {u.value}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{u.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-[#0E131D]/90 px-4 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="font-semibold text-slate-900 dark:text-cyan-300">
          {state.phase === 'live' ? `Fest Status: ${state.liveDayLabel}` : 'Fest Status: 2026 Edition Concluded'}
        </span>
        <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
          {FEST_INFO.datesLabel} · RVITM Bengaluru
        </span>
      </div>
    </div>
  );
}
