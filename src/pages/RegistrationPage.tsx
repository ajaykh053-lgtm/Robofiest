import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Info,
  Printer,
  Search,
} from 'lucide-react';
import type {
  RegistrationPayload,
  RegistrationRecord,
  RoboEvent,
  TeamMemberInput,
} from '../types/robofiesta';
import { ApiError, lookupRegistration, submitRegistration } from '../lib/api';
import { useRouter } from '../lib/router';

interface RegistrationPageProps {
  events: RoboEvent[];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[6-9]\d{9}$/;

function cleanPhone(raw: string) {
  return raw.replace(/[\s\-+()]/g, '').replace(/^91/, '');
}

export function RegistrationPage({ events }: RegistrationPageProps) {
  const { search } = useRouter();
  const initialEventSlug = useMemo(() => {
    const params = new URLSearchParams(search);
    const paramSlug = params.get('event');
    if (paramSlug && events.some((e) => e.slug === paramSlug)) return paramSlug;
    return events[0]?.slug || 'build-your-web';
  }, [search, events]);

  const [tab, setTab] = useState<'register' | 'lookup'>('register');
  const [eventSlug, setEventSlug] = useState(initialEventSlug);
  const selectedEvent = useMemo(
    () => events.find((e) => e.slug === eventSlug) || events[0],
    [events, eventSlug]
  );

  // If event is closed, default cleanly to demo mode; if open, default to live
  const [mode, setMode] = useState<'live' | 'demo'>(() =>
    selectedEvent?.registrationStatus === 'open' ? 'live' : 'demo'
  );

  useEffect(() => {
    if (!selectedEvent) return;
    setMode(selectedEvent.registrationStatus === 'open' ? 'live' : 'demo');
    setTeamSize((prev) =>
      Math.min(Math.max(prev, selectedEvent.minTeamSize), selectedEvent.maxTeamSize)
    );
  }, [selectedEvent]);

  const [leaderName, setLeaderName] = useState('');
  const [leaderEmail, setLeaderEmail] = useState('');
  const [leaderPhone, setLeaderPhone] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [department, setDepartment] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('2nd Year');
  const [teamName, setTeamName] = useState('');
  const [teamSize, setTeamSize] = useState<number>(selectedEvent?.minTeamSize || 1);
  const [additionalMembers, setAdditionalMembers] = useState<TeamMemberInput[]>([]);
  const [agreedToRules, setAgreedToRules] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [step, setStep] = useState<'form' | 'review' | 'confirmed'>('form');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedRecord, setConfirmedRecord] = useState<RegistrationRecord | null>(null);

  // Lookup state
  const [lookupId, setLookupId] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  // Keep additionalMembers array aligned with teamSize - 1
  useEffect(() => {
    const needed = Math.max(0, teamSize - 1);
    setAdditionalMembers((prev) => {
      const next = [...prev];
      while (next.length < needed) next.push({ name: '', email: '', phone: '' });
      return next.slice(0, needed);
    });
  }, [teamSize]);

  const validateClient = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (!selectedEvent) {
      errs.eventSlug = 'Select a valid event.';
      return errs;
    }
    if (mode === 'live' && selectedEvent.registrationStatus !== 'open') {
      errs.eventSlug =
        'Official registrations for this event are closed. Switch to Demo Registration Mode to test the workflow.';
    }
    if (leaderName.trim().length < 2) errs.leaderName = 'Enter participant full name.';
    if (!EMAIL_RE.test(leaderEmail.trim())) errs.leaderEmail = 'Enter a valid email address.';
    if (!PHONE_RE.test(cleanPhone(leaderPhone))) {
      errs.leaderPhone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (collegeName.trim().length < 2) errs.collegeName = 'Enter your college or institution name.';
    if (department.trim().length < 2) errs.department = 'Enter your department.';
    if (!yearOfStudy) errs.yearOfStudy = 'Select your year of study.';

    if (teamSize < selectedEvent.minTeamSize || teamSize > selectedEvent.maxTeamSize) {
      errs.teamSize = `Team size must be between ${selectedEvent.minTeamSize} and ${selectedEvent.maxTeamSize}.`;
    }
    if (selectedEvent.maxTeamSize > 1 && teamSize > 1 && teamName.trim().length < 2) {
      errs.teamName = 'Team name is required for multi-member teams.';
    }

    additionalMembers.forEach((m, idx) => {
      if (m.name.trim().length < 2) {
        errs[`member_${idx}_name`] = `Member ${idx + 2} full name is required.`;
      }
      if (m.email?.trim() && !EMAIL_RE.test(m.email.trim())) {
        errs[`member_${idx}_email`] = `Member ${idx + 2} email is invalid.`;
      }
      if (m.phone?.trim() && !PHONE_RE.test(cleanPhone(m.phone))) {
        errs[`member_${idx}_phone`] = `Member ${idx + 2} mobile must be 10 digits.`;
      }
    });

    if (!agreedToRules) errs.agreedToRules = 'You must agree to the official event rules.';
    return errs;
  };

  const handleContinueToReview = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const errs = validateClient();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setFormError('Please correct the highlighted fields before continuing.');
      return;
    }
    setStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinalSubmit = async () => {
    if (!selectedEvent) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const payload: RegistrationPayload = {
        eventSlug: selectedEvent.slug,
        mode,
        leaderName: leaderName.trim(),
        leaderEmail: leaderEmail.trim(),
        leaderPhone: cleanPhone(leaderPhone),
        collegeName: collegeName.trim(),
        department: department.trim(),
        yearOfStudy,
        teamName: teamSize > 1 ? teamName.trim() : `${leaderName.trim()} (Solo)`,
        teamSize,
        additionalMembers: additionalMembers.map((m) => ({
          name: m.name.trim(),
          email: m.email?.trim() || undefined,
          phone: m.phone ? cleanPhone(m.phone) : undefined,
        })),
        agreedToRules,
      };
      const record = await submitRegistration(payload);
      setConfirmedRecord(record);
      setStep('confirmed');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
        setStep('form');
      } else {
        setFormError('Unable to submit registration right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadSlip = (rec: RegistrationRecord) => {
    const lines = [
      `ROBOFIESTA'26 — REGISTRATION CONFIRMATION`,
      `==========================================`,
      `Registration ID: ${rec.id}`,
      `Mode: ${rec.mode === 'demo' ? 'DEMO MODE (Testing Only)' : 'OFFICIAL REGISTRATION'}`,
      `Status: ${rec.status}`,
      `Verification: ${
        rec.verificationStatus === 'demo-unverified'
          ? 'Demo Mode (OTP services not configured)'
          : 'Pending Organizer Verification'
      }`,
      `Submitted: ${new Date(rec.createdAt).toLocaleString()}`,
      ``,
      `EVENT DETAILS`,
      `Event: ${rec.eventName} (${rec.eventCategory})`,
      `Fee: ${rec.registrationFee}`,
      `Team Name: ${rec.teamName}`,
      `Team Size: ${rec.teamSize}`,
      ``,
      `LEADER DETAILS`,
      `Name: ${rec.leaderName}`,
      `Email: ${rec.leaderEmail}`,
      `Mobile: ${rec.leaderPhone}`,
      `College: ${rec.collegeName}`,
      `Department & Year: ${rec.department} · ${rec.yearOfStudy}`,
      ...(rec.additionalMembers.length > 0
        ? [
            ``,
            `ADDITIONAL MEMBERS`,
            ...rec.additionalMembers.map(
              (m, i) => `${i + 2}. ${m.name}${m.email ? ` (${m.email})` : ''}`
            ),
          ]
        : []),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rec.id}-confirmation.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLookupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupLoading(true);
    try {
      const rec = await lookupRegistration(lookupId.trim(), lookupEmail.trim());
      setConfirmedRecord(rec);
      setStep('confirmed');
      setTab('register');
    } catch (err) {
      setLookupError(
        err instanceof ApiError ? err.message : 'Unable to retrieve registration.'
      );
    } finally {
      setLookupLoading(false);
    }
  };

  const resetForAnother = () => {
    setConfirmedRecord(null);
    setStep('form');
    setLeaderName('');
    setLeaderEmail('');
    setLeaderPhone('');
    setTeamName('');
    setAdditionalMembers([]);
    setAgreedToRules(false);
    setFieldErrors({});
    setFormError(null);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-6 no-print">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
            Event Registration
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
            Complete your individual or team entry for ROBOFIESTA&apos;26 at RVITM Bengaluru.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-slate-200/80 dark:bg-[#101520] p-1 border border-slate-300/60 dark:border-white/10 self-start">
          <button
            type="button"
            onClick={() => setTab('register')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'register'
                ? 'bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 font-semibold'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            New Entry
          </button>
          <button
            type="button"
            onClick={() => setTab('lookup')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'lookup'
                ? 'bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 font-semibold'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Find Confirmation
          </button>
        </div>
      </div>

      {tab === 'lookup' ? (
        <form
          onSubmit={handleLookupSubmit}
          className="mt-8 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Retrieve Confirmation Slip
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Enter your Registration ID (for example <span className="font-mono">RF26-DEMO-A1B2C3</span>) and
            registered leader email address.
          </p>
          {lookupError && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
              {lookupError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="lookup-id" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Registration ID
              </label>
              <input
                id="lookup-id"
                type="text"
                required
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                placeholder="RF26-XXXXXX"
                className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="lookup-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Leader Email Address
              </label>
              <input
                id="lookup-email"
                type="email"
                required
                value={lookupEmail}
                onChange={(e) => setLookupEmail(e.target.value)}
                placeholder="student@college.edu"
                className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={lookupLoading}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-colors"
          >
            <Search className="h-4 w-4" />
            <span>{lookupLoading ? 'Searching...' : 'Retrieve Confirmation'}</span>
          </button>
        </form>
      ) : step === 'confirmed' && confirmedRecord ? (
        <div className="mt-8 rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#0E131D] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-7 w-7 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                  {confirmedRecord.mode === 'demo'
                    ? 'Demo Mode Submission Recorded'
                    : 'Official Registration Confirmed'}
                </p>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {confirmedRecord.eventName}
                </h2>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-xs text-slate-500 dark:text-slate-400">Registration ID</div>
              <div className="font-mono text-lg font-bold text-cyan-600 dark:text-cyan-300">
                {confirmedRecord.id}
              </div>
            </div>
          </div>

          {confirmedRecord.mode === 'demo' && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
              This entry was created in <strong>Demo Registration Mode</strong> because live
              registrations for this event are currently closed/sold out, and Email/SMS OTP
              services are not configured. It is stored in the organizer database under demo mode
              for evaluation.
            </div>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Participant / Leader</dt>
              <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                {confirmedRecord.leaderName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Email & Mobile</dt>
              <dd className="mt-0.5 font-mono text-slate-800 dark:text-slate-200">
                {confirmedRecord.leaderEmail} · {confirmedRecord.leaderPhone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Institution</dt>
              <dd className="mt-0.5 text-slate-800 dark:text-slate-200">
                {confirmedRecord.collegeName} ({confirmedRecord.department}, {confirmedRecord.yearOfStudy})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Team & Size</dt>
              <dd className="mt-0.5 text-slate-800 dark:text-slate-200">
                {confirmedRecord.teamName} · {confirmedRecord.teamSize} member(s)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Entry Fee</dt>
              <dd className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
                {confirmedRecord.registrationFee}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Registration Status</dt>
              <dd className="mt-0.5 font-mono font-semibold text-cyan-600 dark:text-cyan-300">
                {confirmedRecord.status}
              </dd>
            </div>
          </dl>

          {confirmedRecord.additionalMembers.length > 0 && (
            <div className="border-t border-slate-200 dark:border-white/10 pt-4">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Team Roster
              </h3>
              <ul className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
                {confirmedRecord.additionalMembers.map((m, i) => (
                  <li key={i}>
                    {i + 2}. {m.name}
                    {m.email ? ` · ${m.email}` : ''}
                    {m.phone ? ` · ${m.phone}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200 dark:border-white/10 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
            >
              <Printer className="h-4 w-4" />
              <span>Print Confirmation</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadSlip(confirmedRecord)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-white/15 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-cyan-500/60 transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Download Summary</span>
            </button>
            <button
              type="button"
              onClick={resetForAnother}
              className="ml-auto text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300"
            >
              Submit Another Entry
            </button>
          </div>
        </div>
      ) : step === 'review' && selectedEvent ? (
        <div className="mt-8 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-mono text-cyan-600 dark:text-cyan-400">Step 2 of 2 · Review</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
              Verify Your Registration Details
            </h2>
          </div>

          {formError && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-slate-50 dark:bg-[#090C12] p-5 border border-slate-200 dark:border-white/10 text-sm">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Selected Event</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">
                {selectedEvent.name} ({selectedEvent.registrationFee})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Submission Mode</dt>
              <dd className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                {mode === 'demo' ? 'Demo Mode (Testing)' : 'Live Official Entry'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Leader Name</dt>
              <dd className="text-slate-900 dark:text-slate-200">{leaderName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Contact</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-200">
                {leaderEmail} · {cleanPhone(leaderPhone)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Institution</dt>
              <dd className="text-slate-900 dark:text-slate-200">
                {collegeName} ({department} · {yearOfStudy})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Team Size & Name</dt>
              <dd className="text-slate-900 dark:text-slate-200">
                {teamSize} member(s) · {teamSize > 1 ? teamName : `${leaderName} (Solo)`}
              </dd>
            </div>
          </dl>

          {/* Honest Verification Status Notice */}
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#090C12] p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-400">
            <Info className="h-4 w-4 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong>Verification Notice:</strong> Email and SMS OTP delivery providers are not
              configured on this portal. No fake OTP will be simulated; registrations are persisted
              directly to the ROBOFIESTA&apos;26 server database with{' '}
              <span className="font-mono">
                {mode === 'demo' ? 'demo-unverified' : 'pending-organizer-check'}
              </span>{' '}
              verification status.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep('form')}
              className="rounded-lg border border-slate-300 dark:border-white/15 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            >
              Edit Details
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinalSubmit}
              className="rounded-lg bg-cyan-500 px-6 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-colors"
            >
              {submitting
                ? 'Saving Registration...'
                : mode === 'demo'
                  ? 'Confirm Demo Registration'
                  : 'Submit Official Registration'}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleContinueToReview} noValidate className="mt-8 space-y-6">
          {/* Status / Demo Mode Notice */}
          {selectedEvent && selectedEvent.registrationStatus === 'closed' ? (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 flex items-start gap-3 text-sm text-amber-800 dark:text-amber-200">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">
                  {selectedEvent.name} is currently Closed / Sold Out on official ROBOFIESTA&apos;26 listings.
                </p>
                <p className="text-xs opacity-90">
                  Real registrations are blocked for closed events unless reopened by an organizer in
                  the protected console. <strong>Demo Registration Mode</strong> is active below so
                  you can test the complete validation, review, and confirmation slip workflow.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 flex items-start gap-3 text-sm text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <strong>{selectedEvent?.name}</strong> is open for official registration. You may
                submit a live entry or switch to Demo Mode for testing.
              </p>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
            >
              {formError}
            </div>
          )}

          {/* Event & Mode Selection */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              01. Event Selection
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-event" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Select Event *
                </label>
                <select
                  id="reg-event"
                  value={eventSlug}
                  onChange={(e) => setEventSlug(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                >
                  {events.map((ev) => (
                    <option key={ev.slug} value={ev.slug}>
                      {ev.name} ({ev.category} · {ev.registrationStatus === 'open' ? 'Open' : 'Sold Out'})
                    </option>
                  ))}
                </select>
                {fieldErrors.eventSlug && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.eventSlug}</p>
                )}
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Submission Mode
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={selectedEvent?.registrationStatus !== 'open'}
                    onClick={() => setMode('live')}
                    className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                      mode === 'live'
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                        : 'border-slate-300 dark:border-white/15 text-slate-500 dark:text-slate-400 disabled:opacity-45'
                    }`}
                  >
                    Live Entry
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('demo')}
                    className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                      mode === 'demo'
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Demo Mode
                  </button>
                </div>
              </div>
            </div>

            {selectedEvent && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-200 dark:border-white/10 pt-4 text-xs text-slate-600 dark:text-slate-400 font-mono">
                <span>Team Size: {selectedEvent.teamSizeLabel}</span>
                <span>Entry Fee: {selectedEvent.registrationFee}</span>
                <span>Prize Pool: {selectedEvent.prizePool}</span>
              </div>
            )}
          </div>

          {/* Participant / Leader Details */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              02. Participant / Team Leader Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="leader-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name *
                </label>
                <input
                  id="leader-name"
                  type="text"
                  required
                  value={leaderName}
                  onChange={(e) => setLeaderName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                />
                {fieldErrors.leaderName && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.leaderName}</p>
                )}
              </div>

              <div>
                <label htmlFor="leader-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address *
                </label>
                <input
                  id="leader-email"
                  type="email"
                  required
                  value={leaderEmail}
                  onChange={(e) => setLeaderEmail(e.target.value)}
                  placeholder="aarav@college.edu"
                  className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                />
                {fieldErrors.leaderEmail && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.leaderEmail}</p>
                )}
              </div>

              <div>
                <label htmlFor="leader-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Mobile Number (10-digit) *
                </label>
                <input
                  id="leader-phone"
                  type="tel"
                  required
                  value={leaderPhone}
                  onChange={(e) => setLeaderPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                />
                {fieldErrors.leaderPhone && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.leaderPhone}</p>
                )}
              </div>

              <div>
                <label htmlFor="college-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  College / Institution Name *
                </label>
                <input
                  id="college-name"
                  type="text"
                  required
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  placeholder="RV Institute of Technology and Management"
                  className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                />
                {fieldErrors.collegeName && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.collegeName}</p>
                )}
              </div>

              <div>
                <label htmlFor="department" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Department *
                </label>
                <input
                  id="department"
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Computer Science / ECE / Mechanical"
                  className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                />
                {fieldErrors.department && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.department}</p>
                )}
              </div>

              <div>
                <label htmlFor="year-study" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Year of Study *
                </label>
                <select
                  id="year-study"
                  value={yearOfStudy}
                  onChange={(e) => setYearOfStudy(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="Postgraduate">Postgraduate</option>
                </select>
                {fieldErrors.yearOfStudy && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.yearOfStudy}</p>
                )}
              </div>
            </div>
          </div>

          {/* Team Roster */}
          {selectedEvent && selectedEvent.maxTeamSize > 1 && (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                03. Team Configuration ({selectedEvent.teamSizeLabel})
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="team-size" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Total Team Members *
                  </label>
                  <select
                    id="team-size"
                    value={teamSize}
                    onChange={(e) => setTeamSize(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                  >
                    {Array.from(
                      { length: selectedEvent.maxTeamSize - selectedEvent.minTeamSize + 1 },
                      (_, idx) => selectedEvent.minTeamSize + idx
                    ).map((count) => (
                      <option key={count} value={count}>
                        {count} {count === 1 ? 'Member (Solo)' : 'Members'}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.teamSize && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.teamSize}</p>
                  )}
                </div>

                {teamSize > 1 && (
                  <div>
                    <label htmlFor="team-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Team Name *
                    </label>
                    <input
                      id="team-name"
                      type="text"
                      required
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Team Vector"
                      className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                    />
                    {fieldErrors.teamName && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.teamName}</p>
                    )}
                  </div>
                )}
              </div>

              {additionalMembers.length > 0 && (
                <div className="space-y-4 border-t border-slate-200 dark:border-white/10 pt-4">
                  {additionalMembers.map((member, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label
                          htmlFor={`member-${idx}-name`}
                          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Member {idx + 2} Full Name *
                        </label>
                        <input
                          id={`member-${idx}-name`}
                          type="text"
                          required
                          value={member.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAdditionalMembers((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, name: val } : m))
                            );
                          }}
                          className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                        />
                        {fieldErrors[`member_${idx}_name`] && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {fieldErrors[`member_${idx}_name`]}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor={`member-${idx}-email`}
                          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Member {idx + 2} Email (Optional)
                        </label>
                        <input
                          id={`member-${idx}-email`}
                          type="email"
                          value={member.email || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAdditionalMembers((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, email: val } : m))
                            );
                          }}
                          className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                        />
                        {fieldErrors[`member_${idx}_email`] && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {fieldErrors[`member_${idx}_email`]}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor={`member-${idx}-phone`}
                          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Member {idx + 2} Phone (Optional)
                        </label>
                        <input
                          id={`member-${idx}-phone`}
                          type="tel"
                          value={member.phone || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setAdditionalMembers((prev) =>
                              prev.map((m, i) => (i === idx ? { ...m, phone: val } : m))
                            );
                          }}
                          className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                        />
                        {fieldErrors[`member_${idx}_phone`] && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {fieldErrors[`member_${idx}_phone`]}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Declarations */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6 space-y-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={agreedToRules}
                onChange={(e) => setAgreedToRules(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-cyan-500 focus:ring-cyan-500"
              />
              <span className="text-sm text-slate-700 dark:text-slate-300">
                I confirm that all team members are enrolled college students carrying valid ID
                cards and agree to abide by the official rules and coordinator decisions of
                ROBOFIESTA&apos;26.
              </span>
            </label>
            {fieldErrors.agreedToRules && (
              <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors.agreedToRules}</p>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="rounded-lg bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
              >
                Review Registration Details
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
