import { ArrowRight, Calendar, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { FEST_INFO, SPONSORS } from '../data/events';
import type { RoboEvent } from '../types/robofiesta';
import { Link } from '../lib/router';
import { CountdownBanner } from '../components/common/CountdownBanner';
import { HeroRobotScene } from '../components/three/HeroRobotScene';
import { EventArena3D } from '../components/events/EventArena3D';

interface HomePageProps {
  events: RoboEvent[];
}

export function HomePage({ events }: HomePageProps) {
  const day1Highlights = events.filter((e) => e.day === 'Day 1').slice(0, 4);
  const day2Highlights = events.filter((e) => e.day === 'Day 2').slice(0, 4);

  return (
    <div>
      {/* 1. 3D Robotics Command Center Hero */}
      <section className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-400">
              <span>RVITM Bengaluru</span>
              <span aria-hidden="true">·</span>
              <span>{FEST_INFO.datesLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="text-cyan-600 dark:text-cyan-400 font-semibold">Official Portal</span>
            </div>

            <h1 className="font-display text-[clamp(2.25rem,4.5vw,3.75rem)] font-bold leading-[1.06] tracking-tight text-slate-900 dark:text-white text-balance">
              {FEST_INFO.headline}
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
              ROBOFIESTA&apos;26 is RV Institute of Technology and Management&apos;s national-level
              robotics, competitive engineering, and esports arena—bringing 19 multidisciplinary
              challenges to Bengaluru.
            </p>

            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                <span>{FEST_INFO.datesLabel}</span>
              </span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                <span>{FEST_INFO.venueShort}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/events"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap"
              >
                <span>EXPLORE EVENTS</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-white/15 bg-white/70 dark:bg-white/5 px-6 py-3 text-sm font-semibold text-slate-900 dark:text-white hover:border-cyan-500/60 transition-colors whitespace-nowrap"
              >
                REGISTER NOW
              </Link>
            </div>

            <CountdownBanner />
          </div>

          <div className="lg:col-span-6 flex items-stretch">
            <HeroRobotScene />
          </div>
        </div>

        {/* Verified Reference Statistics Strip */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-slate-200 dark:border-white/10 py-6">
          {FEST_INFO.stats.map((stat) => (
            <div key={stat.label} className="space-y-1">
              <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                {stat.value}
              </div>
              <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Featured 3D Event Arena Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-18">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Featured Arena Challenges
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
              Inspect 3D competition arenas across robotics combat, autonomous racing, full-stack
              web sprints, and competitive esports.
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0"
          >
            <span>Explore All 19 Events</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <EventArena3D events={events} compactPreview />
      </section>

      {/* 3. Schedule Preview */}
      <section className="border-y border-slate-200 dark:border-white/10 bg-white/60 dark:bg-[#0B0F17]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-18">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Two-Day Mission Timeline
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Tentative timings from official ROBOFIESTA&apos;26 schedules (subject to minor
                organizer modifications).
              </p>
            </div>
            <Link
              to="/schedule"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0"
            >
              <span>Full Schedule</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3 mb-4">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Day 1 · December 9, 2026
                </h3>
                <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400">9:00 AM IST</span>
              </div>
              <ul className="space-y-3">
                {day1Highlights.map((ev) => (
                  <li
                    key={ev.slug}
                    className="flex items-center justify-between gap-3 text-sm border-b border-slate-100 dark:border-white/5 pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <Link
                      to={`/events/${ev.slug}`}
                      className="font-medium text-slate-900 dark:text-slate-100 hover:text-cyan-500 transition-colors"
                    >
                      {ev.name}
                    </Link>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {ev.timingLabel}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3 mb-4">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Day 2 · December 10, 2026
                </h3>
                <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400">9:00 AM IST</span>
              </div>
              <ul className="space-y-3">
                {day2Highlights.map((ev) => (
                  <li
                    key={ev.slug}
                    className="flex items-center justify-between gap-3 text-sm border-b border-slate-100 dark:border-white/5 pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <Link
                      to={`/events/${ev.slug}`}
                      className="font-medium text-slate-900 dark:text-slate-100 hover:text-cyan-500 transition-colors"
                    >
                      {ev.name}
                    </Link>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {ev.timingLabel}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Registration Callout + Sponsors Preview + Venue */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-18 space-y-16">
        {/* Registration CTA */}
        <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-slate-900 via-[#0E1624] to-[#0A101A] p-8 sm:p-10 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-balance">
              Ready to Enter the ROBOFIESTA&apos;26 Arena?
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Complete team or solo registration in under one minute. Closed events support Demo
              Registration Mode for instant flow testing and confirmation slip generation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/register"
              className="inline-flex items-center justify-center rounded-lg bg-cyan-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap"
            >
              Start Registration
            </Link>
            <Link
              to="/faq"
              className="inline-flex items-center justify-center rounded-lg border border-white/20 px-5 py-3 text-sm font-medium text-white hover:border-cyan-400 transition-colors whitespace-nowrap"
            >
              Read FAQ
            </Link>
          </div>
        </div>

        {/* Sponsors Preview */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Partners & Sponsors
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Verified festival partners alongside slots marked for organizer confirmation.
              </p>
            </div>
            <Link
              to="/sponsors"
              className="text-sm font-semibold text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap"
            >
              All Partner Slots
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SPONSORS.map((sp) => (
              <div
                key={sp.id}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
                    {sp.category}
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">
                    {sp.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {sp.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5 text-xs font-mono text-slate-500">
                  {sp.status === 'verified' ? 'Verified Partner' : 'Placeholder Slot'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Contact & Venue Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6 sm:p-8">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Venue & Organizing Desk
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {FEST_INFO.venueFull}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-sm">
              <a
                href={`mailto:${FEST_INFO.email}`}
                className="inline-flex items-center gap-2 font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>{FEST_INFO.email}</span>
              </a>
              <a
                href="tel:+918957593163"
                className="inline-flex items-center gap-2 font-mono text-slate-700 dark:text-slate-300 hover:text-cyan-500"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>{FEST_INFO.primaryPhone}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-wrap items-center lg:justify-end gap-3">
            <a
              href={FEST_INFO.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-white/15 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-cyan-500/60 transition-colors"
            >
              <span>Google Maps</span>
              <ExternalLink className="h-4 w-4" />
            </a>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-5 py-2.5 text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              <span>Contact Organizers</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
