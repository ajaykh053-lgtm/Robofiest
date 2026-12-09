import { ExternalLink, Mail } from 'lucide-react';
import { FEST_INFO, SPONSORS } from '../data/events';
import { Link } from '../lib/router';

export function SponsorsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
          Sponsors & Festival Partners
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          Official verified partnerships alongside clearly labelled sponsor slots awaiting final
          organizer confirmation.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
        {SPONSORS.map((sponsor) => (
          <div
            key={sponsor.id}
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
                <span className="text-cyan-600 dark:text-cyan-400 font-semibold">
                  {sponsor.category}
                </span>
                <span
                  className={
                    sponsor.status === 'verified'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }
                >
                  {sponsor.status === 'verified' ? 'Verified' : 'Placeholder — TBA'}
                </span>
              </div>

              <div className="mt-5 flex h-20 items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#090C12] px-6">
                {sponsor.status === 'verified' ? (
                  <span className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {sponsor.name}
                  </span>
                ) : (
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 text-center">
                    Sponsor Logo Slot · To be announced
                  </span>
                )}
              </div>

              <h2 className="mt-5 font-display text-xl font-bold text-slate-900 dark:text-white">
                {sponsor.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {sponsor.description}
              </p>
            </div>

            {sponsor.website && (
              <a
                href={sponsor.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-600 dark:text-cyan-400 hover:underline w-fit"
              >
                <span>Visit Partner</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Interested in Sponsoring ROBOFIESTA&apos;26?
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Reach the RVITM organizing team directly at{' '}
            <a
              href={`mailto:${FEST_INFO.email}`}
              className="text-cyan-600 dark:text-cyan-400 hover:underline"
            >
              {FEST_INFO.email}
            </a>{' '}
            or submit a sponsorship inquiry.
          </p>
        </div>
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
        >
          <Mail className="h-4 w-4" />
          <span>Sponsorship Inquiry</span>
        </Link>
      </div>
    </div>
  );
}
