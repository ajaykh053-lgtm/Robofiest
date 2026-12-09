import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, SlidersHorizontal } from 'lucide-react';
import type { EventCategory, RoboEvent } from '../../types/robofiesta';
import { Link } from '../../lib/router';
import { EventDiorama3D } from '../three/EventDiorama3D';
import { EventBlueprintArtwork } from './EventBlueprintArtwork';

interface EventArena3DProps {
  events: RoboEvent[];
  compactPreview?: boolean;
}

const CATEGORIES: Array<'All' | EventCategory> = ['All', 'Technical', 'E-Games', 'Auxiliary'];

export function EventArena3D({ events, compactPreview = false }: EventArena3DProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | EventCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [activeSlug, setActiveSlug] = useState<string>(events[0]?.slug || 'robo-race');

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (selectedCategory !== 'All' && ev.category !== selectedCategory) return false;
      if (statusFilter !== 'all' && ev.registrationStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        ev.name.toLowerCase().includes(q) ||
        ev.shortTagline.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q)
      );
    });
  }, [events, searchQuery, selectedCategory, statusFilter]);

  const displayedEvents = compactPreview ? filteredEvents.slice(0, 6) : filteredEvents;

  const activeEvent =
    filteredEvents.find((e) => e.slug === activeSlug) ||
    filteredEvents[0] ||
    events[0];

  return (
    <div className="space-y-8">
      {/* Control Toolbar: Search + Category Filter + Status Filter */}
      {!compactPreview && (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-slate-200 dark:border-white/10 pb-6">
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 19 arena events..."
              aria-label="Search events"
              className="w-full rounded-lg border border-slate-300 dark:border-white/12 bg-white dark:bg-[#101520] pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Filter by category"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/80 dark:bg-[#111622] p-1 border border-slate-300/60 dark:border-white/10"
            >
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat === 'All' ? `All (${events.length})` : cat}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-200/80 dark:bg-[#111622] p-1 border border-slate-300/60 dark:border-white/10">
              <SlidersHorizontal className="ml-2 h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              {(['all', 'open', 'closed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === st
                      ? 'bg-slate-900 text-white dark:bg-white/15 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {st === 'all' ? 'Any Status' : st === 'open' ? 'Open' : 'Sold Out'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Spatial Arena Stage + Staggered 3D Perspective Nodes */}
      {displayedEvents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#10141E] p-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No matching events found
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Clear your search query or switch category filters to view all 19 ROBOFIESTA&apos;26 events.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setStatusFilter('all');
            }}
            className="mt-5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Sticky Interactive 3D Diorama Inspector */}
          {activeEvent && (
            <div className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 mb-3">
                <div className="flex items-center gap-2 font-mono">
                  <span>{activeEvent.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeEvent.day}</span>
                </div>
                <span
                  className={`font-mono font-medium ${
                    activeEvent.registrationStatus === 'open'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {activeEvent.registrationStatus === 'open' ? 'Registrations Open' : 'Closed / Sold Out'}
                </span>
              </div>

              <EventDiorama3D
                visualType={activeEvent.visualType}
                fallbackImage={activeEvent.heroImage}
                eventName={activeEvent.name}
                heightClass="h-[260px] sm:h-[300px]"
              />

              <div className="mt-5">
                <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {activeEvent.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeEvent.description}
                </p>

                <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-200 dark:border-white/10 pt-4 text-xs">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Prize Pool</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-cyan-300 tabular-nums">
                      {activeEvent.prizePool}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Entry Fee</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      {activeEvent.registrationFee}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Team Size</dt>
                    <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                      {activeEvent.teamSizeLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Schedule</dt>
                    <dd className="mt-0.5 font-mono text-slate-800 dark:text-slate-200">
                      {activeEvent.timingLabel}
                    </dd>
                  </div>
                </dl>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Link
                    to={`/events/${activeEvent.slug}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Open Mission Brief</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to={`/register?event=${encodeURIComponent(activeEvent.slug)}`}
                    className="inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-white/15 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-cyan-500/60 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
                  >
                    {activeEvent.registrationStatus === 'open' ? 'Register Team' : 'Demo Registration'}
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Right Spatial Perspective Arena Nodes (Asymmetric 3D-tilted Interactive Modules) */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 [perspective:1200px]">
            {displayedEvents.map((ev, index) => {
              const isSelected = activeEvent?.slug === ev.slug;
              const isFeaturedWide = index % 5 === 0 && !compactPreview;
              return (
                <article
                  key={ev.slug}
                  onMouseEnter={() => setActiveSlug(ev.slug)}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border transition-all duration-200 will-change-transform ${
                    isFeaturedWide ? 'sm:col-span-2 sm:flex-row' : ''
                  } ${
                    isSelected
                      ? 'border-cyan-500/70 bg-white dark:bg-[#131926] shadow-lg shadow-cyan-500/10 -translate-y-0.5'
                      : 'border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0D111A] hover:border-cyan-500/40 hover:-translate-y-0.5'
                  }`}
                >
                  <div
                    className={`relative overflow-hidden ${
                      isFeaturedWide ? 'h-44 sm:h-auto sm:w-52 shrink-0' : 'h-32 w-full'
                    }`}
                  >
                    <EventBlueprintArtwork
                      visualType={ev.visualType}
                      heroImage={ev.heroImage}
                      eventName={ev.name}
                    />
                    <span className="absolute bottom-2.5 left-3 font-mono text-[11px] font-medium text-slate-200">
                      {String(index + 1).padStart(2, '0')} · {ev.category}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors">
                          <Link to={`/events/${ev.slug}`} className="focus:outline-none">
                            {ev.name}
                          </Link>
                        </h4>
                        <span
                          className={`text-[11px] font-mono whitespace-nowrap shrink-0 ${
                            ev.registrationStatus === 'open'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {ev.registrationStatus === 'open' ? 'Open' : 'Sold Out'}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">
                        {ev.shortTagline}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/70 dark:border-white/8 pt-3 text-xs">
                      <div className="flex items-center gap-2 font-mono text-slate-600 dark:text-slate-300 tabular-nums truncate">
                        <span>{ev.registrationFee}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ev.teamSizeLabel}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setActiveSlug(ev.slug)}
                          className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors"
                        >
                          Preview 3D
                        </button>
                        <Link
                          to={`/events/${ev.slug}`}
                          className="inline-flex items-center gap-0.5 font-semibold text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap"
                        >
                          <span>Details</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
