'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, Users, Wallet, KeyRound, Link2, Activity, RotateCcw, ChefHat, LineChart,
  ShieldCheck, Clock, MapPin, Check, ChevronDown, Store, GraduationCap, Sparkles,
} from 'lucide-react';
import { SquadLogo } from '@/components/shell/AppShell';
import { useCountUp, useHeroParallax, useReveal, useScrollFx, useTilt } from '@/lib/hooks/motion';
import './landing.css';

/* ------------------------------------------------------------------ */
/* Small mock screens used in the hero phone and the pinned 3D story.  */
/* They are illustrations of the real screens, with demo values.       */
/* ------------------------------------------------------------------ */

function ScreenDrop() {
  return (
    <div className="ms">
      <div className="ms-top"><span>Drops</span><b>IIT Delhi</b></div>
      <div className="ms-card">
        <div className="ms-row"><span className="ms-ic tone-blue">D</span><div><b>Hostel 4 pizza drop</b><small>Domino&apos;s · Pizza</small></div></div>
        <div className="ms-price"><span className="grad-text">₹18</span><small>/person delivery</small></div>
        <div className="sq-meter"><i style={{ width: '62%' }} /></div>
        <div className="ms-meta"><span>5/8 joined</span><span>2 more to confirm</span></div>
      </div>
      <div className="ms-card dim">
        <div className="ms-row"><span className="ms-ic tone-red">K</span><div><b>Library late-night</b><small>KFC · Chicken</small></div></div>
        <div className="sq-meter"><i style={{ width: '35%' }} /></div>
      </div>
      <div className="ms-btn">Join this drop</div>
    </div>
  );
}

function ScreenSplit() {
  return (
    <div className="ms">
      <div className="ms-top"><span>Your order</span><b>Hostel 4</b></div>
      <div className="ms-card">
        <div className="ms-line"><span>Farmhouse pizza</span><b>₹249</b></div>
        <div className="ms-line"><span>Garlic bread</span><b>₹119</b></div>
        <div className="ms-line hl"><span>Delivery share (locked)</span><b>₹18</b></div>
        <div className="ms-line tot"><span>You pay</span><b>₹386</b></div>
      </div>
      <div className="ms-split">
        {Array.from({ length: 8 }).map((_, i) => <i key={i} className={i < 6 ? 'on' : ''} />)}
      </div>
      <small className="ms-note">One delivery fee, split across the drop</small>
      <div className="ms-btn">Confirm and pay</div>
    </div>
  );
}

function ScreenCode() {
  return (
    <div className="ms">
      <div className="ms-top"><span>Ready for pickup</span><b>12:40</b></div>
      <div className="ms-ok"><Check size={26} strokeWidth={3} /></div>
      <div className="ms-code">
        <small>Pickup code</small>
        <b>4 8 2 1</b>
      </div>
      <div className="ms-card">
        <div className="ms-line"><span><MapPin size={12} /> Hostel 4 gate</span><b>Counter 2</b></div>
      </div>
      <small className="ms-note">Show this at the pickup point</small>
    </div>
  );
}

function ScreenBoard() {
  return (
    <div className="mb">
      <div className="mb-side">
        <span className="mb-logo" />
        {[0, 1, 2, 3].map((i) => <i key={i} className={i === 0 ? 'on' : ''} />)}
      </div>
      <div className="mb-main">
        <div className="mb-head"><b>Restaurant board</b><span>Batch prep</span></div>
        <div className="mb-cols">
          {[
            ['Confirmed', 'tone-blue', 3],
            ['Preparing', 'tone-amber', 2],
            ['Ready', 'tone-green', 1],
          ].map(([t, tone, n]) => (
            <div key={t as string} className="mb-col">
              <small>{t}</small>
              {Array.from({ length: n as number }).map((_, i) => (
                <div key={i} className="mb-tile"><span className={`mb-dot ${tone}`} /><i /><i className="s" /></div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const FEATURES = [
  { icon: Users, tone: 'tone-blue', t: 'Group drops', d: 'One restaurant, one pickup point, one cutoff. Students join until the drop confirms.' },
  { icon: Wallet, tone: 'tone-violet', t: 'Honest fee split', d: 'The delivery fee is shared across the drop and each share is locked the moment you join.' },
  { icon: Activity, tone: 'tone-green', t: 'Live progress', d: 'Everyone sees the drop fill up in real time, and how many more it needs.' },
  { icon: Link2, tone: 'tone-amber', t: 'Invite links', d: 'Share a drop with friends. Links carry a token, never names, numbers or emails.' },
  { icon: KeyRound, tone: 'tone-blue', t: 'Pickup codes', d: 'Each order gets a code. The counter checks it, so the right food reaches the right person.' },
  { icon: RotateCcw, tone: 'tone-red', t: 'Auto refunds', d: 'If a drop never reaches its minimum by the cutoff, every member is refunded.' },
];

const STEPS = [
  { k: 'Find', t: 'Find a drop near you', d: 'See live drops on campus with the current delivery share and how many people have joined.', Screen: ScreenDrop },
  { k: 'Split', t: 'Join and split the fee', d: 'Pick your items. Your share of one delivery fee is locked in, and it only gets fairer as people join.', Screen: ScreenSplit },
  { k: 'Collect', t: 'Collect with your code', d: 'When the batch is ready, show your pickup code at the pickup point. No crowding at the gate.', Screen: ScreenCode },
];

const MODULES = {
  students: {
    label: 'Students', icon: GraduationCap,
    title: 'Ordering that feels like a plan with friends',
    points: ['Browse live drops and join in a few taps', 'See the price breakdown before you pay', 'Track the drop filling up live', 'Invite friends with a private link'],
    href: '/drops', cta: 'Open student view',
  },
  restaurant: {
    label: 'Restaurant', icon: Store,
    title: 'Batched orders the kitchen can plan for',
    points: ['Confirmed drops arrive as one batch', 'Move a batch from preparing to ready', 'Validate pickup codes at the counter', 'One pickup point per batch'],
    href: '/restaurant', cta: 'Open restaurant board',
  },
  pilot: {
    label: 'Pilot model', icon: LineChart,
    title: 'Numbers you can change, not numbers we made up',
    points: ['Every assumption is a labelled placeholder', 'Adjust awareness, conversion, order value and costs', 'See monthly orders and contribution per scenario', 'Built to be replaced by pilot data'],
    href: '/research', cta: 'Open pilot simulator',
  },
} as const;
type ModuleKey = keyof typeof MODULES;

const FAQ = [
  ['What happens if a drop does not fill?', 'If a drop has not reached its minimum by the cutoff, it expires and every member who paid is refunded automatically.'],
  ['Does my price go up if people leave?', 'No. Your delivery share is locked at the moment you join. More people joining can only make the drop better for later members.'],
  ['What do invite links reveal?', 'Only the drop. An invite link carries a random token. It never contains a name, phone number or email address.'],
  ['How does pickup work?', 'Each order gets a pickup code. The restaurant validates it at the pickup point before handing the order over.'],
  ['Is this live on Swiggy?', 'No. Swiggy Squad is a concept prototype for Swiggy Food for Thought 2.0. It runs on demo data and takes no real payments.'],
];

function Stat({ to, suffix = '', label, sub }: { to: number; suffix?: string; label: string; sub: string }) {
  const { ref, value } = useCountUp(to);
  return (
    <div className="lp-stat" data-reveal="flip" data-tilt>
      <span className="sq-glare" aria-hidden="true" />
      <b><span ref={ref}>{value}</span>{suffix}</b>
      <span>{label}</span>
      <small>{sub}</small>
    </div>
  );
}

export function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const story = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [tab, setTab] = useState<ModuleKey>('students');
  const [open, setOpen] = useState<number | null>(0);

  useScrollFx(root);
  useReveal(root);
  useTilt(root);
  useHeroParallax(hero);

  // Pinned story: which step is showing, from scroll progress through the tall section.
  useEffect(() => {
    const el = story.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      setStep(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length * 0.999)));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); };
  }, []);

  const headline = ['Order', 'together.', 'Pay', 'less.'];
  const mod = MODULES[tab];

  return (
    <div className="lp" ref={root}>
      {/* ---------------- Nav ---------------- */}
      <header className="lp-nav">
        <div className="lp-nav-in">
          <Link href="/" className="sq-brand" aria-label="Swiggy Squad home">
            <SquadLogo />
            <span><b>Swiggy Squad</b><small>Order together on campus</small></span>
          </Link>
          <nav className="lp-links" aria-label="Sections">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#modules">For everyone</a>
            <a href="#faq">FAQ</a>
          </nav>
          <Link href="/drops" className="sq-btn primary lp-shine">Join a drop <ArrowRight size={16} /></Link>
          <span className="lp-progress" aria-hidden="true" />
        </div>
      </header>

      {/* ---------------- Hero ---------------- */}
      <section className="lp-hero" ref={hero} data-sp="exit">
        <div className="lp-floor" aria-hidden="true" />
        <div className="lp-hero-copy">
          <span className="lp-pill"><Sparkles size={14} /> Campus group ordering, reimagined</span>
          <h1 className="lp-h1" aria-label="Order together. Pay less.">
            {headline.map((w, i) => (
              <span key={w}>
                <span className={`lp-word${i % 2 === 1 ? ' grad-text' : ''}`} style={{ ['--i' as string]: i }} aria-hidden="true">{w}</span>
                {i === 1 && <br />}
              </span>
            ))}
          </h1>
          <p className="lp-lede">
            Swiggy Squad turns a hostel full of separate orders into one drop. Students join, split a single
            delivery fee, and collect with a pickup code.
          </p>
          <div className="lp-cta-row">
            <Link href="/drops" className="sq-btn primary lp-shine lp-big">Browse live drops <ArrowRight size={18} /></Link>
            <Link href="/restaurant" className="sq-btn ghost lp-big">Restaurant view</Link>
          </div>
          <ul className="lp-trust">
            <li><ShieldCheck size={15} /> Auto refunds</li>
            <li><Clock size={15} /> Locked delivery share</li>
            <li><KeyRound size={15} /> Pickup codes</li>
          </ul>
        </div>

        <div className="lp-stage" aria-hidden="true">
          <div className="lp-stage-scroll">
            <div className="lp-sway">
              <div className="lp-orbit" />
              <div className="lp-desk"><ScreenBoard /></div>
              <div className="lp-phone"><div className="lp-phone-notch" /><ScreenDrop /></div>
              <div className="lp-cube">
                {['f', 'b', 'l', 'r', 't', 'd'].map((f) => <i key={f} className={`cf ${f}`} />)}
              </div>
              <span className="lp-orb o1" /><span className="lp-orb o2" /><span className="lp-orb o3" />
              <div className="lp-chip c1"><span className="sq-ic sm tone-green"><Check size={16} /></span><div><b>Drop confirmed</b><small>Minimum reached</small></div></div>
              <div className="lp-chip c2"><span className="sq-ic sm tone-violet"><Wallet size={16} /></span><div><b>Fee split 8 ways</b><small>Share locked on join</small></div></div>
              <div className="lp-chip c3"><span className="sq-ic sm tone-amber"><KeyRound size={16} /></span><div><b>Code 4821</b><small>Ready at the gate</small></div></div>
            </div>
          </div>
        </div>

        <a href="#features" className="lp-scroll-cue" aria-label="Scroll to features"><span /></a>
      </section>

      {/* ---------------- Marquee ---------------- */}
      <div className="lp-marquee" aria-hidden="true">
        <div className="lp-marquee-track">
          {[0, 1].map((k) => (
            <div key={k} className="lp-marquee-set">
              {['Campus drops', 'One delivery fee, split', 'Live group progress', 'Private invite links', 'Pickup codes', 'Automatic refunds', 'Batched kitchen prep', 'Editable pilot model'].map((t) => (
                <span key={t}><Sparkles size={14} /> {t}</span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ---------------- Stats (facts about the product, not projections) ---------------- */}
      <section className="lp-sec lp-stats">
        <Stat to={1} label="delivery fee per drop" sub="shared by everyone in it" />
        <Stat to={4} label="steps from join to pickup" sub="find, join, confirm, collect" />
        <Stat to={100} suffix="%" label="refunded if a drop fails" sub="automatic at the cutoff" />
        <Stat to={0} label="personal details in links" sub="invites carry a random token" />
      </section>

      {/* ---------------- Features ---------------- */}
      <section className="lp-sec" id="features">
        <div className="lp-sec-head" data-reveal>
          <span className="eyebrow">Features</span>
          <h2>Everything a campus drop needs, <span className="grad-text">end to end</span></h2>
          <p>From the first student who opens a drop to the last one who collects, every step is built in.</p>
        </div>
        <div className="lp-feats">
          {FEATURES.map(({ icon: Icon, tone, t, d }, i) => (
            <article key={t} className="lp-feat" data-reveal={i % 3 === 0 ? 'left' : i % 3 === 1 ? 'flip' : 'zoom'} data-tilt style={{ ['--d' as string]: `${(i % 3) * 90}ms` }}>
              <span className="sq-glare" aria-hidden="true" />
              <span className={`sq-ic ${tone}`}><Icon size={20} /></span>
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ---------------- Pinned 3D story ---------------- */}
      <section className="lp-story" id="how" ref={story} data-sp="pin">
        <div className="lp-story-sticky">
          <div className="lp-story-copy">
            <span className="eyebrow">How it works</span>
            <h2>Three steps. <span className="grad-text">One drop.</span></h2>
            <ol className="lp-steps">
              {STEPS.map((s, i) => (
                <li key={s.k} className={i === step ? 'on' : i < step ? 'done' : ''}>
                  <span className="n">{i < step ? <Check size={16} strokeWidth={3} /> : i + 1}</span>
                  <div><b>{s.t}</b><p>{s.d}</p></div>
                </li>
              ))}
            </ol>
            <div className="lp-story-bar"><i /></div>
          </div>
          <div className="lp-story-stage" aria-hidden="true">
            <div className="sp-phone">
              <div className="lp-phone-notch" />
              {STEPS.map(({ k, Screen }, i) => (
                <div key={k} className={`sc ${i === step ? 'on' : i < step ? 'past' : 'next'}`}><Screen /></div>
              ))}
            </div>
            <div className={`sp-chip a ${step >= 0 ? 'on' : ''}`}><Users size={15} /> 5 of 8 joined</div>
            <div className={`sp-chip b ${step >= 1 ? 'on' : ''}`}><Wallet size={15} /> Share locked</div>
            <div className={`sp-chip c ${step >= 2 ? 'on' : ''}`}><KeyRound size={15} /> Code ready</div>
          </div>
        </div>
      </section>

      {/* ---------------- Modules ---------------- */}
      <section className="lp-sec" id="modules">
        <div className="lp-sec-head" data-reveal>
          <span className="eyebrow">Built for everyone in the loop</span>
          <h2>One drop, <span className="grad-text">three points of view</span></h2>
        </div>
        <div className="lp-tabs" role="tablist" data-reveal>
          {(Object.keys(MODULES) as ModuleKey[]).map((k) => {
            const Icon = MODULES[k].icon;
            return (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
                <Icon size={16} /> {MODULES[k].label}
              </button>
            );
          })}
        </div>
        <div className="lp-module" data-sp>
          <div className="lp-module-copy" key={tab}>
            <h3>{mod.title}</h3>
            <ul>{mod.points.map((p) => <li key={p}><span><Check size={14} strokeWidth={3} /></span>{p}</li>)}</ul>
            <Link href={mod.href} className="sq-btn primary lp-shine">{mod.cta} <ArrowRight size={16} /></Link>
          </div>
          <div className="dv-wrap" aria-hidden="true">
            <div className="dv-group">
              <div className="dv-laptop">
                <div className="dv-screen" key={tab}>{tab === 'students' ? <ScreenDrop /> : tab === 'restaurant' ? <ScreenBoard /> : <ModelMock />}</div>
                <div className="dv-base" />
              </div>
              <div className="dv-phone"><div className="lp-phone-notch" />{tab === 'restaurant' ? <ScreenCode /> : tab === 'pilot' ? <ScreenSplit /> : <ScreenSplit />}</div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- FAQ ---------------- */}
      <section className="lp-sec lp-faq-sec" id="faq">
        <div className="lp-sec-head" data-reveal>
          <span className="eyebrow">FAQ</span>
          <h2>Questions, <span className="grad-text">answered</span></h2>
        </div>
        <div className="lp-faq">
          {FAQ.map(([q, a], i) => (
            <div key={q} className={`lp-q ${open === i ? 'open' : ''}`} data-reveal style={{ ['--d' as string]: `${i * 60}ms` }}>
              <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                {q} <ChevronDown size={18} />
              </button>
              <div className="lp-a"><div><p>{a}</p></div></div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="lp-sec">
        <div className="lp-final" data-reveal="zoom">
          <span className="ring r1" aria-hidden="true" /><span className="ring r2" aria-hidden="true" /><span className="ring r3" aria-hidden="true" />
          <ChefHat size={34} />
          <h2>Hungry? Your squad is already ordering.</h2>
          <p>Open the live demo, join a drop, and follow it all the way to the pickup code.</p>
          <div className="lp-cta-row center">
            <Link href="/drops" className="sq-btn lp-white lp-big">Start the demo <ArrowRight size={18} /></Link>
            <Link href="/admin" className="sq-btn lp-outline lp-big">Admin and demo tools</Link>
          </div>
        </div>
      </section>

      <footer className="lp-foot">
        <div className="sq-brand"><SquadLogo /><span><b>Swiggy Squad</b><small>Concept prototype · Swiggy Food for Thought 2.0</small></span></div>
        <nav>
          <Link href="/drops">Drops</Link><Link href="/restaurant">Restaurant</Link><Link href="/admin">Admin</Link><Link href="/research">Research</Link><Link href="/feedback">Feedback</Link>
        </nav>
        <small>Demo data only. No real orders or payments are made.</small>
      </footer>
    </div>
  );
}

function ModelMock() {
  return (
    <div className="mm">
      <div className="mb-head"><b>Pilot model</b><span>Placeholders</span></div>
      {[['Average order value', 70], ['Trial conversion', 55], ['Delivery cost', 40]].map(([t, w]) => (
        <div key={t as string} className="mm-row"><small>{t}</small><div className="mm-track"><i style={{ width: `${w}%` }} /><b style={{ left: `${w}%` }} /></div></div>
      ))}
      <div className="mm-bars">{[38, 52, 46, 64, 58, 72, 80].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
    </div>
  );
}
