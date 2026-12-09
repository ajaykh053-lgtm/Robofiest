import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { OFFICIAL_EVENTS } from './src/data/events.ts';
import type {
  ContactMessage,
  EventOverride,
  RegistrationPayload,
  RegistrationRecord,
  RoboEvent,
} from './src/types/robofiesta.ts';

interface OrganizerAccount {
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

interface DatabaseSchema {
  registrations: RegistrationRecord[];
  eventOverrides: Record<string, EventOverride>;
  contactMessages: ContactMessage[];
  organizerAccount: OrganizerAccount | null;
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'robofiesta-db.json');
const COOKIE_NAME = 'rf26_org_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const DEFAULT_DB: DatabaseSchema = {
  registrations: [],
  eventOverrides: {},
  contactMessages: [],
  organizerAccount: null,
};

let writeLock: Promise<void> = Promise.resolve();

async function ensureDb(): Promise<DatabaseSchema> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [],
      eventOverrides:
        parsed.eventOverrides && typeof parsed.eventOverrides === 'object'
          ? parsed.eventOverrides
          : {},
      contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
      organizerAccount: parsed.organizerAccount ?? null,
    };
  } catch {
    await fs.writeFile(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
    return structuredClone(DEFAULT_DB);
  }
}

async function mutateDb<T>(mutator: (db: DatabaseSchema) => T | Promise<T>): Promise<T> {
  let result!: T;
  const task = writeLock.then(async () => {
    const db = await ensureDb();
    result = await mutator(db);
    const tmpPath = `${DB_PATH}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tmpPath, DB_PATH);
  });
  writeLock = task.then(
    () => undefined,
    () => undefined
  );
  await task;
  return result;
}

function getMergedEvents(db: DatabaseSchema): RoboEvent[] {
  return OFFICIAL_EVENTS.map((ev) => {
    const override = db.eventOverrides[ev.slug];
    const liveCount = db.registrations.filter(
      (r) => r.eventSlug === ev.slug && r.mode === 'live' && r.status !== 'cancelled'
    ).length;
    const demoCount = db.registrations.filter(
      (r) => r.eventSlug === ev.slug && r.mode === 'demo' && r.status !== 'cancelled'
    ).length;
    return {
      ...ev,
      ...(override || {}),
      registrationCount: liveCount,
      demoRegistrationCount: demoCount,
    };
  });
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function signSession(email: string): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ email, exp }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySession(token: string | undefined): { email: string } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      email: string;
      exp: number;
    };
    if (!parsed.email || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return { email: parsed.email };
  } catch {
    return null;
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function requireOrganizer(req: Request, res: Response, next: NextFunction) {
  const cookies = parseCookies(req);
  const session = verifySession(cookies[COOKIE_NAME]);
  if (!session) {
    res.status(401).json({ error: 'Unauthorized. Please sign in as an organizer.' });
    return;
  }
  (req as Request & { organizerEmail?: string }).organizerEmail = session.email;
  next();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[6-9]\d{9}$/;

function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-+()]/g, '').replace(/^91/, '');
}

function sanitizeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  const escaped = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${escaped.replace(/"/g, '""')}"`;
}

async function startServer() {
  await ensureDb();
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, fest: "ROBOFIESTA'26" });
  });

  // Public events list
  app.get('/api/events', async (_req, res) => {
    const db = await ensureDb();
    res.json({ events: getMergedEvents(db) });
  });

  // Public single event
  app.get('/api/events/:slug', async (req, res) => {
    const db = await ensureDb();
    const ev = getMergedEvents(db).find((e) => e.slug === req.params.slug);
    if (!ev) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    res.json({ event: ev });
  });

  // Create registration (live or demo)
  app.post('/api/registrations', async (req, res) => {
    const body = req.body as Partial<RegistrationPayload>;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload' });
      return;
    }

    const mode = body.mode === 'demo' ? 'demo' : 'live';
    const eventSlug = String(body.eventSlug || '').trim();
    const leaderName = String(body.leaderName || '').trim();
    const leaderEmail = String(body.leaderEmail || '').trim().toLowerCase();
    const leaderPhone = normalizePhone(String(body.leaderPhone || ''));
    const collegeName = String(body.collegeName || '').trim();
    const department = String(body.department || '').trim();
    const yearOfStudy = String(body.yearOfStudy || '').trim();
    const teamName = String(body.teamName || '').trim();
    const teamSize = Number(body.teamSize || 1);
    const additionalMembers = Array.isArray(body.additionalMembers) ? body.additionalMembers : [];
    const agreedToRules = Boolean(body.agreedToRules);

    const fieldErrors: Record<string, string> = {};

    if (!eventSlug) fieldErrors.eventSlug = 'Please select an event.';
    if (leaderName.length < 2 || leaderName.length > 80) {
      fieldErrors.leaderName = 'Enter participant full name (2–80 characters).';
    }
    if (!EMAIL_RE.test(leaderEmail)) {
      fieldErrors.leaderEmail = 'Enter a valid email address.';
    }
    if (!PHONE_RE.test(leaderPhone)) {
      fieldErrors.leaderPhone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (collegeName.length < 2 || collegeName.length > 120) {
      fieldErrors.collegeName = 'Enter your college or institution name.';
    }
    if (department.length < 2 || department.length > 80) {
      fieldErrors.department = 'Enter your department or stream.';
    }
    if (!yearOfStudy) {
      fieldErrors.yearOfStudy = 'Select your year of study.';
    }
    if (!agreedToRules) {
      fieldErrors.agreedToRules = 'You must agree to the official event rules.';
    }

    try {
      const created = await mutateDb((db) => {
        const event = getMergedEvents(db).find((e) => e.slug === eventSlug);
        if (!event) {
          fieldErrors.eventSlug = 'Selected event does not exist.';
          return { errorStatus: 400 as const, fieldErrors, error: 'Validation failed.' };
        }

        if (mode === 'live' && event.registrationStatus !== 'open') {
          return {
            errorStatus: 409 as const,
            fieldErrors: {
              eventSlug:
                'Live registrations for this event are closed/sold out. Use Demo Registration Mode to test the flow.',
            },
            error:
              'Registrations for this event are currently closed. Switch to Demo Registration Mode to test the journey.',
          };
        }

        if (
          !Number.isInteger(teamSize) ||
          teamSize < event.minTeamSize ||
          teamSize > event.maxTeamSize
        ) {
          fieldErrors.teamSize = `Team size for ${event.name} must be between ${event.minTeamSize} and ${event.maxTeamSize}.`;
        }

        if (event.maxTeamSize > 1 && teamSize > 1 && teamName.length < 2) {
          fieldErrors.teamName = 'Team name is required for multi-member teams.';
        }

        const expectedExtra = Math.max(0, teamSize - 1);
        const cleanedMembers = additionalMembers.slice(0, expectedExtra).map((m, idx) => {
          const mName = String(m?.name || '').trim();
          const mEmail = String(m?.email || '').trim();
          const mPhone = normalizePhone(String(m?.phone || ''));
          if (mName.length < 2) {
            fieldErrors[`member_${idx}_name`] = `Member ${idx + 2} full name is required.`;
          }
          if (mEmail && !EMAIL_RE.test(mEmail)) {
            fieldErrors[`member_${idx}_email`] = `Member ${idx + 2} email is invalid.`;
          }
          if (mPhone && !PHONE_RE.test(mPhone)) {
            fieldErrors[`member_${idx}_phone`] = `Member ${idx + 2} mobile must be 10 digits.`;
          }
          return { name: mName, email: mEmail || undefined, phone: mPhone || undefined };
        });

        if (cleanedMembers.length < expectedExtra) {
          fieldErrors.teamSize = `Please enter details for all ${expectedExtra} additional team members.`;
        }

        if (Object.keys(fieldErrors).length > 0) {
          return { errorStatus: 400 as const, fieldErrors, error: 'Please fix the highlighted errors.' };
        }

        const duplicate = db.registrations.find(
          (r) =>
            r.eventSlug === eventSlug &&
            r.leaderEmail === leaderEmail &&
            r.mode === mode &&
            r.status !== 'cancelled'
        );
        if (duplicate) {
          return {
            errorStatus: 409 as const,
            fieldErrors: {
              leaderEmail: `A ${mode} registration already exists for ${leaderEmail} in ${event.name} (ID: ${duplicate.id}).`,
            },
            error: `Duplicate registration prevented. Existing Registration ID: ${duplicate.id}`,
          };
        }

        const uniqueSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
        const prefix = mode === 'demo' ? 'RF26-DEMO' : 'RF26';
        const record: RegistrationRecord = {
          id: `${prefix}-${uniqueSuffix}`,
          eventSlug: event.slug,
          eventName: event.name,
          eventCategory: event.category,
          registrationFee: event.registrationFee,
          mode,
          leaderName,
          leaderEmail,
          leaderPhone,
          collegeName,
          department,
          yearOfStudy,
          teamName: teamSize > 1 ? teamName : `${leaderName} (Solo)`,
          teamSize,
          additionalMembers: cleanedMembers,
          agreedToRules: true,
          status: mode === 'demo' ? 'demo-submitted' : 'confirmed',
          verificationStatus: mode === 'demo' ? 'demo-unverified' : 'pending-organizer-check',
          createdAt: new Date().toISOString(),
        };

        db.registrations.unshift(record);
        return { record };
      });

      if ('errorStatus' in created && typeof created.errorStatus === 'number') {
        res.status(created.errorStatus).json({
          error: created.error,
          fieldErrors: created.fieldErrors,
        });
        return;
      }

      res.status(201).json({ registration: created.record });
    } catch (err) {
      console.error('Registration error:', err);
      res.status(500).json({ error: 'Server failed to save registration.' });
    }
  });

  // Lookup registration confirmation slip by ID + email
  app.get('/api/registrations/lookup', async (req, res) => {
    const id = String(req.query.id || '').trim().toUpperCase();
    const email = String(req.query.email || '').trim().toLowerCase();
    if (!id || !email) {
      res.status(400).json({ error: 'Registration ID and email are required.' });
      return;
    }
    const db = await ensureDb();
    const found = db.registrations.find(
      (r) => r.id.toUpperCase() === id && r.leaderEmail.toLowerCase() === email
    );
    if (!found) {
      res.status(404).json({ error: 'No matching registration found.' });
      return;
    }
    res.json({ registration: found });
  });

  // Contact form submission
  app.post('/api/contact', async (req, res) => {
    const body = req.body as Partial<ContactMessage>;
    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const phone = normalizePhone(String(body?.phone || ''));
    const subject = String(body?.subject || '').trim();
    const message = String(body?.message || '').trim();

    const fieldErrors: Record<string, string> = {};
    if (name.length < 2 || name.length > 80) fieldErrors.name = 'Enter your full name.';
    if (!EMAIL_RE.test(email)) fieldErrors.email = 'Enter a valid email address.';
    if (phone && !PHONE_RE.test(phone)) fieldErrors.phone = 'Enter a valid 10-digit mobile number.';
    if (subject.length < 3 || subject.length > 120) {
      fieldErrors.subject = 'Enter a clear subject (3–120 characters).';
    }
    if (message.length < 10 || message.length > 2000) {
      fieldErrors.message = 'Message must be between 10 and 2000 characters.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      res.status(400).json({ error: 'Please review the form fields.', fieldErrors });
      return;
    }

    const saved = await mutateDb((db) => {
      const entry: ContactMessage = {
        id: `MSG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        name,
        email,
        phone: phone || undefined,
        subject,
        message,
        createdAt: new Date().toISOString(),
      };
      db.contactMessages.unshift(entry);
      return entry;
    });

    res.status(201).json({ contactMessage: saved });
  });

  // Organizer Auth status
  app.get('/api/organizer/status', async (req, res) => {
    const db = await ensureDb();
    const cookies = parseCookies(req);
    const session = verifySession(cookies[COOKIE_NAME]);
    const envPasscode = process.env.ORGANIZER_ACCESS_KEY?.trim();
    res.json({
      authMode: envPasscode ? 'env' : 'claim',
      initialized: envPasscode ? true : Boolean(db.organizerAccount),
      authenticated: Boolean(session),
      organizerEmail: session?.email ?? null,
    });
  });

  // First-time organizer claim (only when ORGANIZER_ACCESS_KEY is not set and no account exists yet)
  app.post('/api/organizer/claim', async (req, res) => {
    if (process.env.ORGANIZER_ACCESS_KEY?.trim()) {
      res.status(403).json({
        error: 'Organizer credentials are locked to server environment configuration.',
      });
      return;
    }

    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Enter a valid organizer email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Passcode must be at least 8 characters long.' });
      return;
    }

    const outcome = await mutateDb((db) => {
      if (db.organizerAccount) {
        return { conflict: true as const };
      }
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashPassword(password, salt);
      db.organizerAccount = {
        email,
        passwordHash,
        salt,
        createdAt: new Date().toISOString(),
      };
      return { conflict: false as const, email };
    });

    if (outcome.conflict) {
      res.status(409).json({
        error: 'An organizer account has already been initialized. Please sign in.',
      });
      return;
    }

    const token = signSession(outcome.email);
    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_TTL_MS,
    });
    res.status(201).json({ authenticated: true, organizerEmail: outcome.email });
  });

  // Organizer Login
  app.post('/api/organizer/login', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const envPasscode = process.env.ORGANIZER_ACCESS_KEY?.trim();

    if (envPasscode) {
      if (!EMAIL_RE.test(email) || !timingSafeCompare(password, envPasscode)) {
        res.status(401).json({ error: 'Invalid organizer credentials.' });
        return;
      }
      const token = signSession(email);
      res.cookie(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: SESSION_TTL_MS,
      });
      res.json({ authenticated: true, organizerEmail: email });
      return;
    }

    const db = await ensureDb();
    const acct = db.organizerAccount;
    if (!acct) {
      res.status(400).json({
        error: 'Organizer console has not been initialized yet. Create the organizer account first.',
      });
      return;
    }

    const attemptedHash = hashPassword(password, acct.salt);
    if (acct.email !== email || !timingSafeCompare(attemptedHash, acct.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or passcode.' });
      return;
    }

    const token = signSession(acct.email);
    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_TTL_MS,
    });
    res.json({ authenticated: true, organizerEmail: acct.email });
  });

  app.post('/api/organizer/logout', (_req, res) => {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    res.json({ ok: true });
  });

  // Protected Organizer Dashboard Data
  app.get('/api/organizer/dashboard', requireOrganizer, async (_req, res) => {
    const db = await ensureDb();
    const merged = getMergedEvents(db);
    const byEvent: Record<string, { live: number; demo: number }> = {};
    for (const ev of merged) {
      byEvent[ev.slug] = {
        live: ev.registrationCount ?? 0,
        demo: ev.demoRegistrationCount ?? 0,
      };
    }

    res.json({
      registrations: db.registrations,
      messages: db.contactMessages,
      overrides: db.eventOverrides,
      events: merged,
      stats: {
        totalLive: db.registrations.filter((r) => r.mode === 'live').length,
        totalDemo: db.registrations.filter((r) => r.mode === 'demo').length,
        totalMessages: db.contactMessages.length,
        openEvents: merged.filter((e) => e.registrationStatus === 'open').length,
        closedEvents: merged.filter((e) => e.registrationStatus === 'closed').length,
        byEvent,
      },
    });
  });

  // Protected: Update event status or details/placeholders
  app.patch('/api/organizer/events/:slug', requireOrganizer, async (req, res) => {
    const slug = req.params.slug;
    const exists = OFFICIAL_EVENTS.some((e) => e.slug === slug);
    if (!exists) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }

    const body = req.body as Partial<EventOverride>;
    const nextOverride: EventOverride = {
      updatedAt: new Date().toISOString(),
    };
    if (body.registrationStatus === 'open' || body.registrationStatus === 'closed') {
      nextOverride.registrationStatus = body.registrationStatus;
    }
    if (typeof body.registrationFee === 'string' && body.registrationFee.trim()) {
      nextOverride.registrationFee = body.registrationFee.trim().slice(0, 60);
    }
    if (typeof body.prizePool === 'string' && body.prizePool.trim()) {
      nextOverride.prizePool = body.prizePool.trim().slice(0, 120);
    }
    if (typeof body.teamSizeLabel === 'string' && body.teamSizeLabel.trim()) {
      nextOverride.teamSizeLabel = body.teamSizeLabel.trim().slice(0, 60);
    }
    if (typeof body.timingLabel === 'string' && body.timingLabel.trim()) {
      nextOverride.timingLabel = body.timingLabel.trim().slice(0, 80);
    }
    if (typeof body.coordinatorName === 'string' && body.coordinatorName.trim()) {
      nextOverride.coordinatorName = body.coordinatorName.trim().slice(0, 80);
    }
    if (typeof body.coordinatorPhone === 'string' && body.coordinatorPhone.trim()) {
      nextOverride.coordinatorPhone = body.coordinatorPhone.trim().slice(0, 40);
    }
    if (typeof body.placeholderNotes === 'string') {
      nextOverride.placeholderNotes = body.placeholderNotes.trim().slice(0, 300);
    }

    const updatedEvent = await mutateDb((db) => {
      db.eventOverrides[slug] = {
        ...(db.eventOverrides[slug] || {}),
        ...nextOverride,
      };
      return getMergedEvents(db).find((e) => e.slug === slug);
    });

    res.json({ event: updatedEvent });
  });

  // Protected: Update registration status
  app.patch('/api/organizer/registrations/:id', requireOrganizer, async (req, res) => {
    const id = req.params.id;
    const status = req.body?.status;
    if (!['confirmed', 'demo-submitted', 'waitlisted', 'cancelled'].includes(status)) {
      res.status(400).json({ error: 'Invalid status value.' });
      return;
    }

    const updated = await mutateDb((db) => {
      const idx = db.registrations.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      db.registrations[idx].status = status;
      return db.registrations[idx];
    });

    if (!updated) {
      res.status(404).json({ error: 'Registration not found.' });
      return;
    }

    res.json({ registration: updated });
  });

  // Protected: Export registrations CSV
  app.get('/api/organizer/export.csv', requireOrganizer, async (req, res) => {
    const db = await ensureDb();
    const eventFilter = String(req.query.event || '').trim();
    const modeFilter = String(req.query.mode || '').trim();

    const rows = db.registrations.filter((r) => {
      if (eventFilter && eventFilter !== 'all' && r.eventSlug !== eventFilter) return false;
      if (modeFilter && modeFilter !== 'all' && r.mode !== modeFilter) return false;
      return true;
    });

    const headers = [
      'Registration ID',
      'Mode',
      'Status',
      'Event',
      'Category',
      'Team Name',
      'Team Size',
      'Leader Name',
      'Leader Email',
      'Leader Phone',
      'College',
      'Department',
      'Year',
      'Additional Members',
      'Fee',
      'Submitted At',
    ];

    const csvLines = [
      headers.map(sanitizeCsvCell).join(','),
      ...rows.map((r) =>
        [
          r.id,
          r.mode,
          r.status,
          r.eventName,
          r.eventCategory,
          r.teamName,
          r.teamSize,
          r.leaderName,
          r.leaderEmail,
          r.leaderPhone,
          r.collegeName,
          r.department,
          r.yearOfStudy,
          r.additionalMembers.map((m) => m.name).join(' | '),
          r.registrationFee,
          r.createdAt,
        ]
          .map(sanitizeCsvCell)
          .join(',')
      ),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="robofiesta26-registrations.csv"');
    res.send(csvLines.join('\r\n'));
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ROBOFIESTA'26 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
