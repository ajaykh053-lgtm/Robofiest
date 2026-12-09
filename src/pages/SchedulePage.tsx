import { useMemo, useState } from 'react';
import { ArrowUpRight, Clock, Info } from 'lucide-react';
import type { EventCategory, RoboEvent } from '../types/robofiesta';
import { Link } from '../lib/router';

interface SchedulePageProps {
  events: RoboEvent[];
}

export function SchedulePage({ events }: SchedulePageProps) {
  const [selectedDay, setSelectedDay] = useState<'Day 1' | 'Day 2' | 'To be announced'>('Day 1');
  const [category, setCategory] = useState<'All' | EventCategory>('All');

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (e.day !== selectedDay) return false;
      if (category !== 'All' && e.category !== category) return false;
      return true;
    });
  }, [events, selectedDay, category]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white text-balance">
          ROBOFIESTA&apos;26 Mission Schedule
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          Two-day event timeline across December 9–10, 2026 at RV Institute of Technology and
          Management, Bengaluru.
        </p>
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
        <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          Tentative timings shown below are sourced from official ROBOFIESTA&apos;26 listings and
          may be updated by the organizing committee. Events without published slots are clearly
          marked as &ldquo;To be announced&rdquo;.
        </p>
      </div>

      {/* Controls */}
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Schedule Day"
          className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-200/80 dark:bg-[#101520] p-1 border border-slate-300/60 dark:border-white/10"
        >
          {(
            [
              { id: 'Day 1', label: 'Day 1 · Dec 9' },
              { id: 'Day 2', label: 'Day 2 · Dec 10' },
              { id: 'To be announced', label: 'Timings TBA' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selectedDay === tab.id}
              onClick={() => setSelectedDay(tab.id)}
              className={`rounded-md px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedDay === tab.id
                  ? 'bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-200/80 dark:bg-[#101520] p-1 border border-slate-300/60 dark:border-white/10">
          {(['All', 'Technical', 'E-Games', 'Auxiliary'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-slate-900 text-white dark:bg-white/15 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline List */}
      <div className="mt-8 space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No events match this day and category filter.
          </div>
        ) : (
          filtered.map((ev) => (
            <div
              key={ev.slug}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-5 hover:border-cyan-500/40 transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-semibold">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ev.timingLabel}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{ev.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ev.teamSizeLabel}</span>
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  <Link to={`/events/${ev.slug}`} className="hover:text-cyan-500 transition-colors">
                    {ev.name}
                  </Link>
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">{ev.shortTagline}</p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right hidden md:block">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Prize Pool</div>
                  <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                    {ev.prizePool}
                  </div>
                </div>
                <Link
                  to={`/events/${ev.slug}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-cyan-500/60 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors whitespace-nowrap"
                >
                  <span>View Brief</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
