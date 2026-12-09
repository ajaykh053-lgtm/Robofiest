import { Moon, Sun } from 'lucide-react';
import { FEST_INFO } from '../../data/events';
import { Link } from '../../lib/router';

interface FooterProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

export function Footer({ isDark, onToggleTheme }: FooterProps) {
  return (
    <footer className="relative z-10 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#06080C] text-slate-600 dark:text-slate-400 no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <Link
              to="/"
              className="inline-block font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              ROBOFIESTA&apos;26
            </Link>
            <p className="text-sm leading-relaxed max-w-md">
              National-level robotics, coding, and e-games technical festival hosted by RV Institute
              of Technology and Management (RVITM), Bengaluru.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-md">
              {FEST_INFO.venueFull}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-white/12 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-cyan-500/60 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors"
              >
                {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
              </button>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-slate-900 dark:text-white">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  Events Arena
                </Link>
              </li>
              <li>
                <Link to="/schedule" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  Schedule
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  Registration
                </Link>
              </li>
              <li>
                <Link to="/sponsors" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  Sponsors
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-slate-900 dark:text-white">
              Featured Events
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/events/robo-race" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  Robo Race
                </Link>
              </li>
              <li>
                <Link to="/events/robo-sumo" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  Robo Sumo
                </Link>
              </li>
              <li>
                <Link to="/events/build-your-web" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  Build Your Web
                </Link>
              </li>
              <li>
                <Link to="/events/code-battle" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  Code Battle
                </Link>
              </li>
              <li>
                <Link to="/events/valorant" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  Valorant
                </Link>
              </li>
              <li>
                <Link to="/events/ctf" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  CTF
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-slate-900 dark:text-white">
              Official Contact
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href={`mailto:${FEST_INFO.email}`}
                  className="text-cyan-600 dark:text-cyan-400 hover:underline break-all"
                >
                  {FEST_INFO.email}
                </a>
              </li>
              <li>
                <a
                  href="tel:+918957593163"
                  className="font-mono hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors"
                >
                  {FEST_INFO.primaryPhone}
                </a>
              </li>
              <li>
                <a
                  href={FEST_INFO.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors"
                >
                  Google Maps Directions
                </a>
              </li>
              <li>
                <Link to="/contact" className="hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors">
                  Send an Inquiry
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 dark:border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; 2026 ROBOFIESTA&apos;26 · RV Institute of Technology and Management, Bengaluru.
          </p>
          <p>
            Official Reference:{' '}
            <a
              href={FEST_INFO.officialWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-slate-800 dark:hover:text-slate-300"
            >
              robofiesta.in
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
