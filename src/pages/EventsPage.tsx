import type { RoboEvent } from '../types/robofiesta';
import { EventArena3D } from '../components/events/EventArena3D';

interface EventsPageProps {
  events: RoboEvent[];
}

export function EventsPage({ events }: EventsPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-3xl mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white text-balance">
          3D Event Arena — All 19 Competitions
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          Select or hover any event panel to inspect its 3D arena model, verify team rules, and
          open its dedicated mission brief.
        </p>
      </div>

      <EventArena3D events={events} />
    </div>
  );
}
