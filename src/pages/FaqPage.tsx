import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../data/events';
import { Link } from '../lib/router';

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
          Frequently Asked Questions
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          Verified eligibility, team size, venue, and registration information for ROBOFIESTA&apos;26.
        </p>
      </div>

      <div className="mt-10 divide-y divide-slate-200 dark:divide-white/10 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D]">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.question} className="p-5 sm:p-6">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 text-left"
              >
                <span className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                  {item.question}
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-cyan-500' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  <p>{item.answer}</p>
                  {!item.confirmed && (
                    <p className="text-xs font-mono text-amber-600 dark:text-amber-400">
                      Status: Requires organizer confirmation
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-5">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Still have a question for an event coordinator or the fest committee?
        </p>
        <Link
          to="/contact"
          className="rounded-lg bg-cyan-500 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
        >
          Contact Organizers
        </Link>
      </div>
    </div>
  );
}
