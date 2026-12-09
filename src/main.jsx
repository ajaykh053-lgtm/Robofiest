import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, NavLink, Route, Routes, Link } from 'react-router-dom';
import PixelSnow from './PixelSnow';
import './styles.css';

const events = [
  ['01', 'BGMI', 'E-Games'], ['02', 'Bug Squash', 'Technical'],
  ['03', 'Chess', 'Auxiliary'], ['04', 'Clash Royale', 'E-Games'],
  ['05', 'Code Battle', 'Technical'], ['06', 'CTF', 'Technical'],
  ['07', 'FIFA', 'E-Games'], ['08', 'Free Fire', 'E-Games'],
  ['09', 'IPL Auction', 'Auxiliary'], ['10', 'Minecraft', 'E-Games'],
  ['11', 'Football Auction', 'Auxiliary'], ['12', 'Robo Race', 'Technical'],
  ['13', 'Robo Sumo', 'Technical'], ['14', 'Save the Egg', 'Technical'],
  ['15', 'Tech Auction', 'Technical'], ['16', 'Treasure Hunt', 'Auxiliary'],
  ['17', 'Waste Drift', 'Technical'], ['18', 'Valorant', 'E-Games'],
  ['19', 'Build Your Web', 'Technical']
];

const team = [
  ['Dr. Manjunatha Prasad', 'Vice Principal, RVITM'],
  ['Dr. Nagashettappa Biradar', 'Principal, RVITM'],
  ['Dr. Madhumathy P', 'Associate Professor'],
  ['Rohan', 'Speakers / Hospitality'], ['Parth', 'Design'],
  ['Jai Swaroop', 'Events'], ['Biswadip', 'Website'],
  ['Manas', 'On-Ground'], ['Arijeet', 'Media'],
  ['Shashwat', 'Events'], ['Mitali', 'Decor'],
  ['Sagar', 'Coordination'], ['Jayesh', 'Decor'],
  ['Manish', 'DOP'], ['Celina', 'Design'],
  ['Aneesh', 'Finance'], ['Saumil', 'Events / E-Games'],
  ['Vansh', 'Technical'], ['Shrestha', 'PR'], ['Aarya', 'Technical']
];

function PixelRobot({ small = false }) {
  return <div className={`pixel-robot ${small ? 'small' : ''}`} aria-hidden="true">
    <span className="antenna" /><div className="robot-head"><i /><i /><b /></div>
    <div className="robot-body">✦</div>
  </div>;
}

function Header() {
  return <header className="nav-wrap"><nav className="navbar">
    <Link className="brand" to="/"><span className="brand-mark">RB</span> ROBOFIESTA’26</Link>
    <button className="menu" aria-label="Open menu" onClick={() => document.body.classList.toggle('menu-open')}>☰</button>
    <div className="nav-links">
      <NavLink to="/" end>Home</NavLink>
      <NavLink to="/events">Events</NavLink>
      <a href="/#schedule">Schedule</a>
      <NavLink to="/team">Team</NavLink>
      <NavLink to="/contact">Contact</NavLink>
    </div>
  </nav></header>;
}

function Footer() {
  return <footer className="footer">
    <div><strong>ROBOFIESTA’26</strong><p>RVITM · Bengaluru, Karnataka</p></div>
    <div className="footer-links"><a href="https://www.instagram.com/robofiesta.rvitm">IG</a><a href="https://www.linkedin.com/in/tfc-rvitm">IN</a><a href="mailto:robofiesta.rvitm@rvei.edu.in">MAIL</a></div>
  </footer>;
}

function Countdown() {
  const start = new Date('2026-12-09T09:00:00+05:30');
  const diff = Math.max(0, start - new Date());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor(diff / 3600000) % 24;
  const mins = Math.floor(diff / 60000) % 60;
  return <div className="countdown">
    {[['DAYS', days], ['HOURS', hours], ['MINS', mins]].map(([label, value]) =>
      <div key={label}><b>{String(value).padStart(2, '0')}</b><span>{label}</span></div>)}
  </div>;
}

function Home() {
  return <main>
    <section className="hero zone">
      <PixelSnow
        className="hero-pixel-snow"
        color="#ffffff"
        variant="snowflake"
        density={0.55}
        speed={1}
        wind={0.25}
        flakeSize={0.3}
        pixelSize={2}
        glow={0.8}
        mouseInteraction={false}
        sway={0.45}
        depth={0.35}
      />
      <div className="stars" /><PixelRobot />
      <div className="hero-copy">
        <p className="eyebrow">RVITM PRESENTS · ANNUAL TECH FEST</p>
        <h1>ROBOFIESTA<span>’26</span></h1>
        <p>Two days of robotics, innovation, competition, workshops, and high-voltage ideas.</p>
        <div className="hero-actions"><Link className="button" to="/events">Explore Events ✦</Link><Link className="button ghost" to="/accommodation">Accommodation ✦</Link></div>
      </div>
      <a className="scroll-cue" href="#mission">SCROLL TO ENTER THE ARENA ↓</a>
    </section>
    <section className="stats"><div><strong>19</strong><span>Arena challenges</span></div><div><strong>₹1L+</strong><span>Prize pool</span></div><div><strong>2</strong><span>Days of innovation</span></div><div><strong>1500+</strong><span>Participants</span></div></section>
    <section id="mission" className="mission zone">
      <p className="eyebrow dark">TRANSMISSION RECEIVED</p>
      <h2>ROBOFIESTA’26</h2>
      <p className="lede">RoboFiesta’26 brings together the sharpest student builders for two days of robotics, innovation, competition, workshops, and high-voltage ideas.</p>
      <p className="countdown-label">FEST STARTS IN</p><Countdown />
      <a className="button dark-button" href="#schedule">View Schedule ✦</a>
    </section>
    <section className="arenas">
      <p className="eyebrow">LEVEL SELECT</p><h2>CHOOSE YOUR ARENA</h2>
      <p>All 19 events are sold out. Registration is closed.</p>
      <Link className="button" to="/events">Enter Events Page ✦</Link>
    </section>
    <section id="schedule" className="schedule zone">
      <p className="eyebrow dark">COMMAND CENTER</p><h2>MISSION TIMELINE</h2>
      <div className="schedule-grid">
        <article><h3>Technical <small>5 events</small></h3><div><b>Robo Race</b><span>9:00 AM – 1:00 PM · Sold out</span></div><div><b>Build Your Web</b><span>11:00 AM – 5:00 PM · Sold out</span></div><div><b>Code Battle</b><span>11:00 AM – 1:00 PM · Sold out</span></div><div><b>Bug Squash</b><span>2:00 PM – 4:00 PM · Sold out</span></div><div><b>Robo Sumo</b><span>2:00 PM – 4:00 PM · Sold out</span></div></article>
        <article><h3>Auxiliary <small>2 events</small></h3><div><b>Football Auction</b><span>11:00 AM – 4:00 PM · Sold out</span></div><div><b>Treasure Hunt</b><span>12:00 PM – 5:00 PM · Sold out</span></div></article>
        <article><h3>E-Games <small>3 events</small></h3><div><b>BGMI</b><span>9:00 AM – 4:00 PM · Sold out</span></div><div><b>Valorant</b><span>9:00 AM – 5:00 PM · Sold out</span></div><div><b>Clash Royale</b><span>11:00 AM – 1:00 PM · Sold out</span></div></article>
      </div>
    </section>
  </main>;
}

function Events() {
  return  <main className="inner-page"> <section className="page-head"><p class="eyebrow">POSTER WALL</p><h1>EVENTS</h1><p>All 19 events are sold out. Registration is closed.</p></section>
    <section className="poster-grid">{events.map(([number, name, category]) =>
      <article className="poster-card" key={name}><div className="poster-art"><span>{name.slice(0, 1)}</span><i>★</i></div><div className="poster-meta"><small>LEVEL {number}</small><h2>{name}</h2><p>{category} · Sold out</p></div></article>)}</section>
  </main>;
}

function Team() {
  return <main className="inner-page"><section className="page-head"><p className="eyebrow">CREW QUARTERS</p><h1>THE TEAM</h1><p>The organisers, builders, and volunteers powering RoboFiesta’26.</p></section>
    <section className="team-grid">{team.map(([name, role]) => <article key={name}><div className="avatar"><PixelRobot small /></div><h2>{name}</h2><p>{role}</p></article>)}</section>
  </main>;
}

function Contact() {
  return <main className="inner-page contact-page"><section className="contact-layout"><div><p className="eyebrow">COMMS BAY</p><h1>CONTACT <span>US</span></h1><p>Questions about events, registration, sponsorships, or getting your bot through the front gate?</p></div>
    <form onSubmit={e => { e.preventDefault(); alert('Transmission sent!'); }}><label>Name<input required placeholder="Your name" /></label><label>Email<input required type="email" placeholder="you@example.com" /></label><label>Message<textarea required rows="5" placeholder="How can we help?" /></label><button className="button" type="submit">Send Transmission ✦</button></form></section></main>;
}

function Accommodation() {
  return <main className="inner-page"><section className="status-card"><PixelRobot /><p className="eyebrow">ACCOMMODATION STATUS</p><h1>Accommodation is full</h1><p>We’re unable to provide any more accommodation for RoboFiesta ’26.</p><Link className="button" to="/">Back to Home ✦</Link></section></main>;
}

function App() {
  return <BrowserRouter><div className="site"><Header /><Routes><Route path="/" element={<Home />} /><Route path="/events" element={<Events />} /><Route path="/team" element={<Team />} /><Route path="/contact" element={<Contact />} /><Route path="/accommodation" element={<Accommodation />} /></Routes><Footer /></div></BrowserRouter>;
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
