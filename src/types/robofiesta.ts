export type EventCategory = 'Technical' | 'E-Games' | 'Auxiliary';

export type RegistrationStatus = 'open' | 'closed';

export type VisualModelType =
  | 'robo-race'
  | 'robo-sumo'
  | 'build-your-web'
  | 'code-battle'
  | 'bug-squash'
  | 'ctf'
  | 'save-the-egg'
  | 'waste-drift'
  | 'bgmi'
  | 'valorant'
  | 'free-fire'
  | 'clash-royale'
  | 'chess'
  | 'fifa'
  | 'minecraft'
  | 'ipl-auction'
  | 'moneyball'
  | 'tech-auction'
  | 'treasure-hunt';

export interface RoboEvent {
  slug: string;
  name: string;
  category: EventCategory;
  shortTagline: string;
  description: string;
  day: 'Day 1' | 'Day 2' | 'To be announced';
  dateLabel: string;
  timingLabel: string;
  venueLabel: string;
  minTeamSize: number;
  maxTeamSize: number;
  teamSizeLabel: string;
  registrationFee: string;
  prizePool: string;
  coordinatorName: string;
  coordinatorPhone: string;
  registrationStatus: RegistrationStatus;
  rulebookUrl: string | null;
  rulebookStatus: string;
  rules: string[];
  eligibility: string[];
  visualType: VisualModelType;
  heroImage?: string;
  placeholderNotes?: string;
  registrationCount?: number;
  demoRegistrationCount?: number;
}

export interface EventOverride {
  registrationStatus?: RegistrationStatus;
  registrationFee?: string;
  prizePool?: string;
  teamSizeLabel?: string;
  timingLabel?: string;
  coordinatorName?: string;
  coordinatorPhone?: string;
  placeholderNotes?: string;
  updatedAt?: string;
}

export interface TeamMemberInput {
  name: string;
  email?: string;
  phone?: string;
}

export interface RegistrationPayload {
  eventSlug: string;
  mode: 'live' | 'demo';
  leaderName: string;
  leaderEmail: string;
  leaderPhone: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  teamName: string;
  teamSize: number;
  additionalMembers: TeamMemberInput[];
  agreedToRules: boolean;
}

export interface RegistrationRecord extends RegistrationPayload {
  id: string;
  eventName: string;
  eventCategory: EventCategory;
  registrationFee: string;
  status: 'confirmed' | 'demo-submitted' | 'waitlisted' | 'cancelled';
  verificationStatus: 'demo-unverified' | 'pending-organizer-check';
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface OrganizerDashboardData {
  registrations: RegistrationRecord[];
  messages: ContactMessage[];
  overrides: Record<string, EventOverride>;
  stats: {
    totalLive: number;
    totalDemo: number;
    totalMessages: number;
    openEvents: number;
    closedEvents: number;
    byEvent: Record<string, { live: number; demo: number }>;
  };
}
