import { useCallback, useEffect, useState } from 'react';
import { OFFICIAL_EVENTS } from './data/events';
import { fetchEvents } from './lib/api';
import { RouterProvider, useRouter } from './lib/router';
import type { RoboEvent } from './types/robofiesta';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { CursorCommandField } from './components/three/CursorCommandField';
import { HomePage } from './pages/HomePage';
import { EventsPage } from './pages/EventsPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { SchedulePage } from './pages/SchedulePage';
import { RegistrationPage } from './pages/RegistrationPage';
import { SponsorsPage } from './pages/SponsorsPage';
import { FaqPage } from './pages/FaqPage';
import { ContactPage } from './pages/ContactPage';
import { OrganizerDashboardPage } from './pages/OrganizerDashboardPage';

function AppShell() {
  const { pathname } = useRouter();
  const [events, setEvents] = useState<RoboEvent[]>(OFFICIAL_EVENTS);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('rf26_theme');
      if (saved === 'light') return false;
      return true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('rf26_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const reloadEvents = useCallback(async () => {
    try {
      const data = await fetchEvents();
      if (data.length > 0) setEvents(data);
    } catch {
      // Keep official static fallback if server temporarily unavailable
    }
  }, []);

  useEffect(() => {
    reloadEvents();
  }, [reloadEvents]);

  const renderRoute = () => {
    if (pathname === '/' || pathname === '') {
      return <HomePage events={events} />;
    }
    if (pathname === '/events') {
      return <EventsPage events={events} />;
    }
    if (pathname.startsWith('/events/')) {
      const slug = decodeURIComponent(pathname.slice('/events/'.length).replace(/\/+$/, ''));
      const matched = events.find((e) => e.slug === slug);
      return <EventDetailPage event={matched} />;
    }
    if (pathname === '/schedule') {
      return <SchedulePage events={events} />;
    }
    if (pathname === '/register') {
      return <RegistrationPage events={events} />;
    }
    if (pathname === '/sponsors') {
      return <SponsorsPage />;
    }
    if (pathname === '/faq') {
      return <FaqPage />;
    }
    if (pathname === '/contact') {
      return <ContactPage />;
    }
    if (pathname === '/organizer') {
      return <OrganizerDashboardPage onEventsChanged={reloadEvents} />;
    }
    return <HomePage events={events} />;
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#F4F6FA] text-slate-900 dark:bg-[#080A0F] dark:text-slate-100">
      <CursorCommandField isDark={isDark} />
      <Header />
      <main className="relative z-10 flex-1">{renderRoute()}</main>
      <Footer isDark={isDark} onToggleTheme={() => setIsDark((v) => !v)} />
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <AppShell />
    </RouterProvider>
  );
}
