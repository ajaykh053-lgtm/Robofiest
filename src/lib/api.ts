import type {
  ContactMessage,
  EventOverride,
  OrganizerDashboardData,
  RegistrationPayload,
  RegistrationRecord,
  RoboEvent,
} from '../types/robofiesta';

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;
  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data?.error || `Request failed (${res.status})`,
      res.status,
      data?.fieldErrors
    );
  }
  return data as T;
}

export async function fetchEvents(): Promise<RoboEvent[]> {
  const res = await requestJson<{ events: RoboEvent[] }>('/api/events');
  return res.events;
}

export async function fetchEventBySlug(slug: string): Promise<RoboEvent> {
  const res = await requestJson<{ event: RoboEvent }>(`/api/events/${encodeURIComponent(slug)}`);
  return res.event;
}

export async function submitRegistration(
  payload: RegistrationPayload
): Promise<RegistrationRecord> {
  const res = await requestJson<{ registration: RegistrationRecord }>('/api/registrations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.registration;
}

export async function lookupRegistration(
  id: string,
  email: string
): Promise<RegistrationRecord> {
  const params = new URLSearchParams({ id, email });
  const res = await requestJson<{ registration: RegistrationRecord }>(
    `/api/registrations/lookup?${params.toString()}`
  );
  return res.registration;
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<ContactMessage> {
  const res = await requestJson<{ contactMessage: ContactMessage }>('/api/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.contactMessage;
}

export async function fetchOrganizerStatus(): Promise<{
  authMode: 'env' | 'claim';
  initialized: boolean;
  authenticated: boolean;
  organizerEmail: string | null;
}> {
  return requestJson('/api/organizer/status');
}

export async function claimOrganizerAccount(email: string, password: string) {
  return requestJson<{ authenticated: boolean; organizerEmail: string }>('/api/organizer/claim', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function loginOrganizer(email: string, password: string) {
  return requestJson<{ authenticated: boolean; organizerEmail: string }>('/api/organizer/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function logoutOrganizer() {
  return requestJson<{ ok: boolean }>('/api/organizer/logout', { method: 'POST' });
}

export async function fetchOrganizerDashboard(): Promise<
  OrganizerDashboardData & { events: RoboEvent[] }
> {
  return requestJson('/api/organizer/dashboard');
}

export async function updateOrganizerEvent(
  slug: string,
  override: EventOverride
): Promise<RoboEvent> {
  const res = await requestJson<{ event: RoboEvent }>(
    `/api/organizer/events/${encodeURIComponent(slug)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(override),
    }
  );
  return res.event;
}

export async function updateRegistrationStatus(
  id: string,
  status: RegistrationRecord['status']
): Promise<RegistrationRecord> {
  const res = await requestJson<{ registration: RegistrationRecord }>(
    `/api/organizer/registrations/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
  return res.registration;
}
