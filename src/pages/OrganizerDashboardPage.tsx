import { Fragment, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Download, Lock, LogOut, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import type { OrganizerDashboardData, RegistrationRecord, RoboEvent } from '../types/robofiesta';
import {
  ApiError,
  claimOrganizerAccount,
  fetchOrganizerDashboard,
  fetchOrganizerStatus,
  loginOrganizer,
  logoutOrganizer,
  updateOrganizerEvent,
  updateRegistrationStatus,
} from '../lib/api';

interface OrganizerDashboardPageProps {
  onEventsChanged: () => void;
}

export function OrganizerDashboardPage({ onEventsChanged }: OrganizerDashboardPageProps) {
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'env' | 'claim'>('claim');
  const [initialized, setInitialized] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [organizerEmail, setOrganizerEmail] = useState<string | null>(null);

  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [dashboard, setDashboard] = useState<(OrganizerDashboardData & { events: RoboEvent[] }) | null>(
    null
  );
  const [dashError, setDashError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'registrations' | 'events' | 'messages'>('registrations');

  const [regSearch, setRegSearch] = useState('');
  const [regEventFilter, setRegEventFilter] = useState('all');
  const [regModeFilter, setRegModeFilter] = useState<'all' | 'live' | 'demo'>('all');
  const [expandedRegId, setExpandedRegId] = useState<string | null>(null);

  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    registrationStatus: 'open' | 'closed';
    registrationFee: string;
    prizePool: string;
    timingLabel: string;
    coordinatorName: string;
    coordinatorPhone: string;
    placeholderNotes: string;
  } | null>(null);
  const [savingEvent, setSavingEvent] = useState(false);

  const loadDashboard = useCallback(async () => {
    setDashError(null);
    try {
      const data = await fetchOrganizerDashboard();
      setDashboard(data);
    } catch (err) {
      setDashError(err instanceof ApiError ? err.message : 'Unable to load organizer dashboard.');
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const status = await fetchOrganizerStatus();
        setAuthMode(status.authMode);
        setInitialized(status.initialized);
        setAuthenticated(status.authenticated);
        setOrganizerEmail(status.organizerEmail);
        if (status.authenticated) {
          await loadDashboard();
        }
      } catch {
        setAuthError('Unable to check organizer authentication status.');
      } finally {
        setAuthLoading(false);
      }
    })();
  }, [loadDashboard]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      if (!initialized && authMode === 'claim') {
        const res = await claimOrganizerAccount(emailInput.trim(), passInput);
        setInitialized(true);
        setAuthenticated(res.authenticated);
        setOrganizerEmail(res.organizerEmail);
      } else {
        const res = await loginOrganizer(emailInput.trim(), passInput);
        setAuthenticated(res.authenticated);
        setOrganizerEmail(res.organizerEmail);
      }
      setPassInput('');
      await loadDashboard();
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Authentication failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logoutOrganizer();
    setAuthenticated(false);
    setOrganizerEmail(null);
    setDashboard(null);
  };

  const filteredRegistrations = useMemo(() => {
    if (!dashboard) return [];
    const q = regSearch.trim().toLowerCase();
    return dashboard.registrations.filter((r) => {
      if (regEventFilter !== 'all' && r.eventSlug !== regEventFilter) return false;
      if (regModeFilter !== 'all' && r.mode !== regModeFilter) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.leaderName.toLowerCase().includes(q) ||
        r.leaderEmail.toLowerCase().includes(q) ||
        r.teamName.toLowerCase().includes(q) ||
        r.collegeName.toLowerCase().includes(q)
      );
    });
  }, [dashboard, regSearch, regEventFilter, regModeFilter]);

  const startEditingEvent = (ev: RoboEvent) => {
    setEditingSlug(ev.slug);
    setEditDraft({
      registrationStatus: ev.registrationStatus,
      registrationFee: ev.registrationFee,
      prizePool: ev.prizePool,
      timingLabel: ev.timingLabel,
      coordinatorName: ev.coordinatorName,
      coordinatorPhone: ev.coordinatorPhone,
      placeholderNotes: ev.placeholderNotes || '',
    });
  };

  const handleSaveEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingSlug || !editDraft) return;
    setSavingEvent(true);
    try {
      await updateOrganizerEvent(editingSlug, editDraft);
      setEditingSlug(null);
      setEditDraft(null);
      await loadDashboard();
      onEventsChanged();
    } catch (err) {
      setDashError(err instanceof ApiError ? err.message : 'Failed to update event.');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleQuickToggleStatus = async (ev: RoboEvent) => {
    const nextStatus = ev.registrationStatus === 'open' ? 'closed' : 'open';
    try {
      await updateOrganizerEvent(ev.slug, { registrationStatus: nextStatus });
      await loadDashboard();
      onEventsChanged();
    } catch (err) {
      setDashError(err instanceof ApiError ? err.message : 'Failed to toggle event status.');
    }
  };

  const handleRegStatusChange = async (id: string, status: RegistrationRecord['status']) => {
    try {
      await updateRegistrationStatus(id, status);
      await loadDashboard();
    } catch (err) {
      setDashError(err instanceof ApiError ? err.message : 'Failed to update status.');
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-slate-500">
        Verifying organizer session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <Lock className="h-6 w-6 text-cyan-500" />
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {!initialized && authMode === 'claim'
                  ? 'Initialize Organizer Console'
                  : 'Organizer Sign In'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Protected ROBOFIESTA&apos;26 management console
              </p>
            </div>
          </div>

          {!initialized && authMode === 'claim' && (
            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3.5 text-xs leading-relaxed text-cyan-800 dark:text-cyan-200">
              No organizer account has been claimed yet on this server. Set your authorized
              organizer email and passcode (8+ characters) to secure the console.
            </div>
          )}

          {authError && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label htmlFor="org-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Organizer Email
              </label>
              <input
                id="org-email"
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="robofiesta.rvitm@rvei.edu.in"
                className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="org-pass" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {authMode === 'env' ? 'Organizer Access Key' : 'Organizer Passcode'}
              </label>
              <input
                id="org-pass"
                type="password"
                required
                minLength={8}
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-colors"
            >
              {authSubmitting
                ? 'Authenticating...'
                : !initialized && authMode === 'claim'
                  ? 'Create Organizer Credentials'
                  : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const exportUrl = `/api/organizer/export.csv?event=${encodeURIComponent(
    regEventFilter
  )}&mode=${encodeURIComponent(regModeFilter)}`;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono text-cyan-600 dark:text-cyan-400">
            <ShieldCheck className="h-4 w-4" />
            <span>Authenticated Organizer: {organizerEmail}</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
            ROBOFIESTA&apos;26 Organizer Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-cyan-500/50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <a
            href={exportUrl}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-white/15 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-red-500"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {dashError && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          {dashError}
        </div>
      )}

      {dashboard && (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Live Registrations</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {dashboard.stats.totalLive}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Demo Registrations</div>
              <div className="mt-1 font-mono text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {dashboard.stats.totalDemo}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Open / Closed Events</div>
              <div className="mt-1 font-mono text-2xl font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
                {dashboard.stats.openEvents} / {dashboard.stats.closedEvents}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Contact Inquiries</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {dashboard.stats.totalMessages}
              </div>
            </div>
          </div>

          {/* Section Tabs */}
          <div className="inline-flex rounded-lg bg-slate-200/80 dark:bg-[#101520] p-1 border border-slate-300/60 dark:border-white/10">
            {(
              [
                { id: 'registrations', label: `Registrations (${dashboard.registrations.length})` },
                { id: 'events', label: `Manage 19 Events` },
                { id: 'messages', label: `Inquiries (${dashboard.messages.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === t.id
                    ? 'bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'registrations' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="search"
                  value={regSearch}
                  onChange={(e) => setRegSearch(e.target.value)}
                  placeholder="Search by ID, leader, email, team, or college..."
                  className="flex-1 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0E131D] px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                />
                <select
                  value={regEventFilter}
                  onChange={(e) => setRegEventFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0E131D] px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <option value="all">All Events</option>
                  {dashboard.events.map((ev) => (
                    <option key={ev.slug} value={ev.slug}>
                      {ev.name}
                    </option>
                  ))}
                </select>
                <select
                  value={regModeFilter}
                  onChange={(e) => setRegModeFilter(e.target.value as 'all' | 'live' | 'demo')}
                  className="rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0E131D] px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <option value="all">All Modes</option>
                  <option value="live">Live Only</option>
                  <option value="demo">Demo Only</option>
                </select>
              </div>

              {filteredRegistrations.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-10 text-center text-sm text-slate-500">
                  No registrations recorded matching your filters yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D]">
                  <table className="min-w-full divide-y divide-slate-200 dark:divide-white/10 text-left text-xs sm:text-sm">
                    <thead className="bg-slate-50 dark:bg-[#090C12] text-xs font-semibold text-slate-600 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-3">Reg ID</th>
                        <th className="px-4 py-3">Event</th>
                        <th className="px-4 py-3">Leader & Team</th>
                        <th className="px-4 py-3">College</th>
                        <th className="px-4 py-3">Mode</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                      {filteredRegistrations.map((reg) => {
                        const expanded = expandedRegId === reg.id;
                        return (
                          <Fragment key={reg.id}>
                            <tr className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                              <td className="px-4 py-3 font-mono font-semibold text-cyan-600 dark:text-cyan-400 whitespace-nowrap">
                                {reg.id}
                              </td>
                              <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                                {reg.eventName}
                              </td>
                              <td className="px-4 py-3">
                                <div className="font-medium text-slate-900 dark:text-slate-100">
                                  {reg.leaderName}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {reg.teamName} ({reg.teamSize})
                                </div>
                              </td>
                              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                {reg.collegeName}
                              </td>
                              <td className="px-4 py-3 font-mono text-xs">
                                <span
                                  className={
                                    reg.mode === 'demo'
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : 'text-emerald-600 dark:text-emerald-400'
                                  }
                                >
                                  {reg.mode}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  aria-label={`Status for ${reg.id}`}
                                  value={reg.status}
                                  onChange={(e) =>
                                    handleRegStatusChange(
                                      reg.id,
                                      e.target.value as RegistrationRecord['status']
                                    )
                                  }
                                  className="rounded border border-slate-300 dark:border-white/15 bg-transparent px-2 py-1 text-xs font-mono text-slate-900 dark:text-white"
                                >
                                  <option value="confirmed">confirmed</option>
                                  <option value="demo-submitted">demo-submitted</option>
                                  <option value="waitlisted">waitlisted</option>
                                  <option value="cancelled">cancelled</option>
                                </select>
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => setExpandedRegId(expanded ? null : reg.id)}
                                  className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
                                >
                                  {expanded ? 'Hide' : 'View'}
                                </button>
                              </td>
                            </tr>
                            {expanded && (
                              <tr className="bg-slate-50 dark:bg-[#090C12]">
                                <td colSpan={7} className="px-4 py-4 text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                                  <div>
                                    <strong>Contact:</strong> {reg.leaderEmail} · {reg.leaderPhone} ·{' '}
                                    {reg.department} ({reg.yearOfStudy})
                                  </div>
                                  <div>
                                    <strong>Submitted:</strong> {new Date(reg.createdAt).toLocaleString()}
                                  </div>
                                  {reg.additionalMembers.length > 0 && (
                                    <div>
                                      <strong>Team Members:</strong>{' '}
                                      {reg.additionalMembers.map((m) => m.name).join(', ')}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'events' && (
            <div className="space-y-4">
              {editingSlug && editDraft && (
                <form
                  onSubmit={handleSaveEvent}
                  className="rounded-2xl border border-cyan-500/40 bg-white dark:bg-[#0E131D] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Edit Event Details & Placeholders: {editingSlug}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSlug(null);
                        setEditDraft(null);
                      }}
                      className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Registration Status</label>
                      <select
                        value={editDraft.registrationStatus}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            registrationStatus: e.target.value as 'open' | 'closed',
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3 py-2 text-slate-900 dark:text-white"
                      >
                        <option value="closed">Closed / Sold Out</option>
                        <option value="open">Open for Registration</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Registration Fee</label>
                      <input
                        type="text"
                        value={editDraft.registrationFee}
                        onChange={(e) => setEditDraft({ ...editDraft, registrationFee: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3 py-2 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Prize Pool</label>
                      <input
                        type="text"
                        value={editDraft.prizePool}
                        onChange={(e) => setEditDraft({ ...editDraft, prizePool: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3 py-2 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Timing</label>
                      <input
                        type="text"
                        value={editDraft.timingLabel}
                        onChange={(e) => setEditDraft({ ...editDraft, timingLabel: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3 py-2 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Coordinator Name</label>
                      <input
                        type="text"
                        value={editDraft.coordinatorName}
                        onChange={(e) => setEditDraft({ ...editDraft, coordinatorName: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3 py-2 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Coordinator Phone</label>
                      <input
                        type="text"
                        value={editDraft.coordinatorPhone}
                        onChange={(e) => setEditDraft({ ...editDraft, coordinatorPhone: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3 py-2 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs text-slate-500 mb-1">Organizer Update Note</label>
                      <input
                        type="text"
                        value={editDraft.placeholderNotes}
                        onChange={(e) => setEditDraft({ ...editDraft, placeholderNotes: e.target.value })}
                        placeholder="Optional campus room number or rulebook note..."
                        className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3 py-2 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingEvent}
                    className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{savingEvent ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </form>
              )}

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D]">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-white/10 text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 dark:bg-[#090C12] text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Event</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Fee · Prize</th>
                      <th className="px-4 py-3">Live / Demo</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                    {dashboard.events.map((ev) => (
                      <tr key={ev.slug}>
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                          {ev.name}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{ev.category}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                          {ev.registrationFee} · {ev.prizePool}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums">
                          {ev.registrationCount ?? 0} / {ev.demoRegistrationCount ?? 0}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleQuickToggleStatus(ev)}
                            className={`rounded px-2.5 py-1 text-xs font-mono font-semibold transition-colors ${
                              ev.registrationStatus === 'open'
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {ev.registrationStatus === 'open' ? 'Open' : 'Closed'}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => startEditingEvent(ev)}
                            className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
                          >
                            Edit Info
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'messages' && (
            <div className="space-y-4">
              {dashboard.messages.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-10 text-center text-sm text-slate-500">
                  No contact form inquiries yet.
                </div>
              ) : (
                dashboard.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
                      <span>
                        {msg.id} · {msg.name} ({msg.email})
                      </span>
                      <span>{new Date(msg.createdAt).toLocaleString()}</span>
                    </div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{msg.subject}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{msg.message}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
