import { ArrowLeft, Calendar, Download, FileText, MapPin, Phone, Trophy, Users } from 'lucide-react';
import type { RoboEvent } from '../types/robofiesta';
import { Link } from '../lib/router';
import { EventDiorama3D } from '../components/three/EventDiorama3D';

interface EventDetailPageProps {
  event: RoboEvent | undefined;
}

export function EventDetailPage({ event }: EventDetailPageProps) {
  if (!event) {
    return (
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Event Not Found
        </h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">
          The requested ROBOFIESTA&apos;26 event could not be located.
        </p>
        <Link
          to="/events"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Events Arena</span>
        </Link>
      </section>
    );
  }

  const handleDownloadBrief = () => {
    const content = [
      `ROBOFIESTA'26 — OFFICIAL EVENT BRIEF`,
      `=====================================`,
      `Event: ${event.name}`,
      `Category: ${event.category}`,
      `Status: ${event.registrationStatus === 'open' ? 'Registrations Open' : 'Closed / Sold Out'}`,
      `Date: ${event.dateLabel}`,
      `Timing: ${event.timingLabel}`,
      `Venue: ${event.venueLabel}`,
      `Team Size: ${event.teamSizeLabel}`,
      `Registration Fee: ${event.registrationFee}`,
      `Prize Pool: ${event.prizePool}`,
      `Coordinator: ${event.coordinatorName} (${event.coordinatorPhone})`,
      ``,
      `DESCRIPTION:`,
      event.description,
      ``,
      `RULES:`,
      ...event.rules.map((r, i) => `${i + 1}. ${r}`),
      ``,
      `ELIGIBILITY:`,
      ...event.eligibility.map((e, i) => `${i + 1}. ${e}`),
      ``,
      `Rulebook Status: ${event.rulebookStatus}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${event.slug}-mission-brief.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const isPhoneNumeric = /\d{7,}/.test(event.coordinatorPhone);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="mb-8">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>All 19 Events</span>
        </Link>
      </div>

      {/* Top Split: Interactive 3D Visual + Key Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-4">
          <EventDiorama3D
            visualType={event.visualType}
            fallbackImage={event.heroImage}
            eventName={event.name}
            heightClass="h-[320px] sm:h-[400px]"
          />
          {event.heroImage && (
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10">
              <img
                src={event.heroImage}
                alt={`${event.name} reference visual`}
                referrerPolicy="no-referrer"
                className="h-48 w-full object-cover"
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
              <span>{event.category}</span>
              <span aria-hidden="true">·</span>
              <span>{event.day}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  event.registrationStatus === 'open'
                    ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                    : 'text-amber-600 dark:text-amber-400 font-semibold'
                }
              >
                {event.registrationStatus === 'open' ? 'Registrations Open' : 'Closed / Sold Out'}
              </span>
            </div>

            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              {event.name}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {event.description}
            </p>
          </div>

          {/* Verified Specs Grid */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-5">
            <div className="flex items-start gap-3">
              <Trophy className="h-4 w-4 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Prize Pool</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-cyan-300 tabular-nums">
                  {event.prizePool}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FileText className="h-4 w-4 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Registration Fee</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                  {event.registrationFee}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users className="h-4 w-4 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Team Size</dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-200">
                  {event.teamSizeLabel}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="h-4 w-4 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Date & Timing</dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-200">
                  {event.dateLabel} · <span className="font-mono">{event.timingLabel}</span>
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 sm:col-span-2">
              <MapPin className="h-4 w-4 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Venue</dt>
                <dd className="mt-0.5 text-sm text-slate-800 dark:text-slate-200">{event.venueLabel}</dd>
              </div>
            </div>
          </dl>

          {/* Coordinator Contact */}
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Phone className="h-4 w-4 text-cyan-500 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Senior Event Coordinator</p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {event.coordinatorName}
                </p>
              </div>
            </div>
            {isPhoneNumeric ? (
              <a
                href={`tel:+91${event.coordinatorPhone.replace(/\D/g, '')}`}
                className="font-mono text-sm font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
              >
                +91 {event.coordinatorPhone}
              </a>
            ) : (
              <span className="text-xs font-mono text-amber-600 dark:text-amber-400">
                Contact: {event.coordinatorPhone}
              </span>
            )}
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            {event.registrationStatus === 'open' ? (
              <Link
                to={`/register?event=${encodeURIComponent(event.slug)}`}
                className="inline-flex items-center justify-center rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap"
              >
                Register for {event.name}
              </Link>
            ) : (
              <Link
                to={`/register?event=${encodeURIComponent(event.slug)}`}
                className="inline-flex items-center justify-center rounded-lg bg-amber-500/15 border border-amber-500/40 px-5 py-3 text-sm font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 transition-colors whitespace-nowrap"
              >
                Closed / Sold Out — Try Demo Registration
              </Link>
            )}

            <button
              type="button"
              onClick={handleDownloadBrief}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-white/15 px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-cyan-500/60 transition-colors whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Download Summary (.txt)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Rules, Eligibility & Rulebook */}
      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-slate-200 dark:border-white/10 pt-10">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Rules & Format
          </h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {event.rules.map((rule, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400 mt-0.5">
                  {String(i + 1).padStart(2, '0')}.
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Eligibility
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {event.eligibility.map((item, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400 mt-0.5">
                    {String(i + 1).padStart(2, '0')}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Official Rulebook
            </h3>
            {event.rulebookUrl ? (
              <a
                href={event.rulebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
              >
                <Download className="h-4 w-4" />
                <span>Download Official PDF Rulebook</span>
              </a>
            ) : (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {event.rulebookStatus}
              </p>
            )}
            {event.placeholderNotes && (
              <p className="mt-3 border-t border-slate-200 dark:border-white/10 pt-3 text-xs text-cyan-700 dark:text-cyan-300">
                Organizer Update: {event.placeholderNotes}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
