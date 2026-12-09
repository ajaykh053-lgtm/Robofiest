import { useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, Mail, MapPin, Phone, Send } from 'lucide-react';
import { FEST_INFO } from '../data/events';
import { ApiError, submitContactMessage } from '../lib/api';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.name = 'Enter your full name.';
    if (!EMAIL_RE.test(email.trim())) errs.email = 'Enter a valid email address.';
    if (subject.trim().length < 3) errs.subject = 'Enter a concise subject.';
    if (message.trim().length < 10) errs.message = 'Message must be at least 10 characters.';

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const saved = await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubmittedId(saved.id);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setFormError('Failed to send message. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-3xl mb-10">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
          Contact & Venue
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          Reach the ROBOFIESTA&apos;26 organizing team at RV Institute of Technology and Management,
          Bengaluru.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6 space-y-5">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Official Email
                </h2>
                <a
                  href={`mailto:${FEST_INFO.email}`}
                  className="mt-1 block text-sm font-semibold text-cyan-600 dark:text-cyan-400 hover:underline break-all"
                >
                  {FEST_INFO.email}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Organizer Helpline
                </h2>
                <a
                  href="tel:+918957593163"
                  className="mt-1 block font-mono text-sm font-semibold text-slate-900 dark:text-white hover:text-cyan-500"
                >
                  {FEST_INFO.primaryPhone}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Campus Venue
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {FEST_INFO.venueFull}
                </p>
                <a
                  href={FEST_INFO.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {submittedId ? (
            <div className="rounded-2xl border border-emerald-500/40 bg-white dark:bg-[#0E131D] p-8 space-y-4">
              <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Inquiry Recorded
                </h2>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Your message has been saved for the ROBOFIESTA&apos;26 organizing team under
                reference <span className="font-mono font-semibold">{submittedId}</span>.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedId(null)}
                className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E131D] p-6 sm:p-8 space-y-4"
            >
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Send a Message to Organizers
              </h2>

              {formError && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Your Name *
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                  />
                  {fieldErrors.name && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="c-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Mobile Number (Optional)
                  </label>
                  <input
                    id="c-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="c-subject" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Subject *
                  </label>
                  <input
                    id="c-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Event rule query / Sponsorship / Venue"
                    className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                  />
                  {fieldErrors.subject && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.subject}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="c-msg" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Message *
                </label>
                <textarea
                  id="c-msg"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090C12] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                />
                {fieldErrors.message && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-colors"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? 'Sending...' : 'Send Message'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
