import { useState } from 'react'

const STEPS = [
  {
    title: 'Subtract 5 from both sides',
    math: '2x = 12',
    why: 'A balance stays level only if you take the same amount off both sides.',
  },
  {
    title: 'Divide both sides by 2',
    math: 'x = 6',
    why: 'x was multiplied by 2, so dividing by 2 undoes it.',
  },
]

const FEATURES = [
  {
    term: 'Photo or type',
    desc: 'Handwriting, printed pages, or a pasted question — all three work.',
  },
  {
    term: 'Confirmation first',
    desc: 'You check and edit what we read before anything gets solved. No silent guesses.',
  },
  {
    term: 'Why under every step',
    desc: 'Each step carries the rule or reason behind it, so the next similar question is easier.',
  },
  {
    term: 'Concept summary',
    desc: 'The underlying idea distilled at the end — the bit worth remembering.',
  },
  {
    term: 'Ask follow-ups',
    desc: 'Questions like “why did we do that in step 2?” stay bound to the solution you are reading.',
  },
  {
    term: 'Beginner or advanced',
    desc: 'Plain language by default; denser, more formal explanations when you are ready for them.',
  },
]

const HOW = [
  {
    title: 'Show the question',
    desc: 'Snap a photo of handwriting or a printed page, or just type the question in.',
  },
  {
    title: 'Confirm what we read',
    desc: 'Recognition is shown back to you, editable, before any solving happens.',
  },
  {
    title: 'Learn the solution',
    desc: 'Numbered steps with a why under each, the concept to remember, then follow-up chat.',
  },
]

const TIERS = [
  {
    name: 'Free',
    price: '£0',
    period: '',
    note: 'For everyday homework.',
    features: [
      '5 questions a day',
      'Beginner explanations',
      'Follow-up questions',
      'Photo and typed input',
    ],
    cta: 'Start free',
    featured: false,
  },
  {
    name: 'Pro',
    price: '£7',
    period: '/month',
    note: 'For exam season and beyond.',
    features: [
      'Unlimited questions',
      'Advanced explanation mode',
      'Saved question history',
      'Priority processing',
    ],
    cta: 'Choose Pro',
    featured: true,
  },
  {
    name: 'Classroom',
    price: '£25',
    period: '/month',
    note: 'For teachers and tutors.',
    features: [
      'Everything in Pro',
      'Class codes for students',
      'Progress overview',
      'Priority support',
    ],
    cta: 'Contact us',
    featured: false,
  },
]

const SUBJECTS = [
  { name: 'Linear equations', eg: '2x + 5 = 17' },
  { name: 'Simultaneous equations', eg: 'y = 2x,  x + y = 9' },
  { name: 'Quadratics', eg: 'x² − 5x + 6 = 0' },
  { name: 'Indices & surds', eg: '2³ · 2⁴ ÷ 2²' },
  { name: 'Fractions & ratio', eg: '¾ + ⅝' },
  { name: 'Differentiation', eg: 'd/dx (3x² + 2x)' },
  { name: 'Integration', eg: '∫ 2x dx' },
  { name: 'Trigonometry', eg: 'sin θ = ¾' },
  { name: 'Probability', eg: 'P(A ∪ B)' },
  { name: 'Statistics', eg: 'mean, median, mode' },
]

const COMPARE: { row: string; us: string | boolean; them: string | boolean }[] = [
  { row: 'Numbered working, not just a final answer', us: true, them: false },
  { row: 'A written reason under every step', us: true, them: false },
  { row: 'You confirm what was read before solving', us: true, them: false },
  { row: 'Concept summary at the end', us: true, them: false },
  { row: 'Follow-up questions bound to that solution', us: true, them: false },
  { row: 'Plain language and formal modes', us: true, them: false },
  { row: 'Instant answer when you only want the answer', us: false, them: true },
]

const AUDIENCE = [
  {
    title: 'Students',
    desc: 'Stuck on homework at 10pm. Get the working, the reason, and the confidence to do the next one alone.',
    tag: 'Homework & revision',
  },
  {
    title: 'Self-learners',
    desc: 'Working through a textbook or an online course without a tutor nearby. Ask “why” as many times as you need.',
    tag: 'Learn at your pace',
  },
  {
    title: 'Teachers & tutors',
    desc: 'Show worked examples with reasons attached, assign via class codes, and see where the class is slipping.',
    tag: 'Classroom ready',
  },
]

const FAQ = [
  {
    q: 'What can Calcstep read?',
    a: 'Handwriting, printed pages, screenshots, and typed input. Recognition is always shown back to you, editable, before any solving begins — nothing runs on a silent guess.',
  },
  {
    q: 'Is this just another answer machine?',
    a: 'No. The answer is the last line, not the product. Every step arrives with the rule or reason behind it, plus a concept summary, so the next similar question is easier.',
  },
  {
    q: 'Which levels is it built for?',
    a: 'Beginner-friendly plain language by default, with a denser formal mode on Pro for A-level, further maths, and early undergraduate work.',
  },
  {
    q: 'What is the difference between Free and Pro?',
    a: 'Free covers five questions a day with beginner explanations and follow-ups. Pro removes the limit, unlocks advanced explanation mode, saved history, and priority processing.',
  },
  {
    q: 'When do payments start?',
    a: 'Payments arrive with launch. During the beta every account gets Pro features free — no card required to start.',
  },
  {
    q: 'Does it work on a phone?',
    a: 'Yes. The photo flow is designed for a phone camera — snap the question, confirm the reading, and read the steps on the same device.',
  },
]

const PRINCIPLES = [
  'Free to start',
  'Mathematics only',
  'Confirm before solving',
  'Reasons, not shortcuts',
  'Works on your phone',
]

function Logo() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="7" fill="#161E33" />
      <path
        d="M6 23h5v-5h5v-5h5v-5h5"
        stroke="#FFD84D"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="square"
      />
    </svg>
  )
}

function DemoCard() {
  return (
    <div className="demo" aria-label="Example solution for solving 2x plus 5 equals 17">
      <p className="demo-q">Solve 2x + 5 = 17</p>
      {STEPS.map((step, i) => (
        <div className="demo-step" key={step.title}>
          <p className="demo-head">
            <span className="demo-num">#{i + 1}</span> {step.title}
          </p>
          <p className="demo-math">{step.math}</p>
          <p className="demo-why">
            <b>Why:</b> {step.why}
          </p>
        </div>
      ))}
      <p className="demo-concept">
        <b>Concept:</b> inverse operations — undo each action in reverse order.
      </p>
      <p className="demo-answer">
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <circle cx="9" cy="9" r="9" fill="#159A63" />
          <path
            d="M5 9.2l2.6 2.6L13 6.5"
            stroke="#fff"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        x = 6
      </p>
    </div>
  )
}

export function Nav() {
  const [menuOpen, setMenuOpen] = useState(false)
  const authed = Boolean(
    typeof localStorage !== 'undefined' && localStorage.getItem('calcstep.token'),
  )
  const admin =
    typeof localStorage !== 'undefined' &&
    localStorage.getItem('calcstep.admin') === '1'
  const mobileLinks = (
    <>
      <a href="/#how" onClick={() => setMenuOpen(false)}>
        How it works
      </a>
      <a href="/#features" onClick={() => setMenuOpen(false)}>
        Features
      </a>
      <a href="/#pricing" onClick={() => setMenuOpen(false)}>
        Pricing
      </a>
      <a href="/#faq" onClick={() => setMenuOpen(false)}>
        FAQ
      </a>
      {authed ? (
        <a href="/dashboard" onClick={() => setMenuOpen(false)}>
          Dashboard
        </a>
      ) : (
        <a href="/login" onClick={() => setMenuOpen(false)}>
          Log in
        </a>
      )}
      {admin && (
        <a href="/admin" onClick={() => setMenuOpen(false)}>
          Admin
        </a>
      )}
      <a href="/terms" onClick={() => setMenuOpen(false)}>
        Terms
      </a>
      <a href="/privacy" onClick={() => setMenuOpen(false)}>
        Privacy
      </a>
    </>
  )
  return (
    <header className="nav">
      <div className="container nav-inner">
        <a className="brand" href="/">
          <Logo />
          Calcstep
        </a>
        <nav className="nav-links" aria-label="Main">
          <a href="/#how">How it works</a>
          <a href="/#features">Features</a>
          <a href="/#pricing">Pricing</a>
          <a href="/#faq">FAQ</a>
          {authed ? (
            <a href="/dashboard">Dashboard</a>
          ) : (
            <a href="/login">Log in</a>
          )}
          {admin && <a href="/admin">Admin</a>}
          <a className="btn btn-primary btn-sm" href="/signup">
            Try it free
          </a>
        </nav>
        <button
          type="button"
          className="menu-btn"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true">
            {menuOpen ? (
              <path
                d="M3 3l14 8M17 3L3 11"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M1 1h18M1 7h18M1 13h18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      </div>
      {menuOpen && (
        <div className="container nav-mobile" onClick={() => setMenuOpen(false)}>
          {mobileLinks}
        </div>
      )}
    </header>
  )
}

function Hero() {
  return (
    <section className="container hero">
      <div>
        <h1>Learn the steps, not just the answer.</h1>
        <p className="hero-sub">
          Photograph or type a maths question. Calcstep reads it, lets you
          confirm what it saw, then teaches the full solution — every step, and
          why it is allowed.
        </p>
        <div className="hero-ctas">
          <a className="btn btn-primary" href="#how">
            See how it works
          </a>
          <a className="btn btn-ghost" href="#pricing">
            View pricing
          </a>
        </div>
        <p className="hero-note">
          Mathematics only · Works on your phone · Free to start
        </p>
      </div>
      <DemoCard />
    </section>
  )
}

function Principles() {
  return (
    <div className="principles" aria-label="Product principles">
      <div className="container principles-inner">
        {PRINCIPLES.map((p) => (
          <span key={p} className="principle">
            <svg width="14" height="14" viewBox="0 0 18 18" aria-hidden="true">
              <circle cx="9" cy="9" r="9" fill="var(--tick)" />
              <path
                d="M5 9.2l2.6 2.6L13 6.5"
                stroke="#fff"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {p}
          </span>
        ))}
      </div>
    </div>
  )
}

function How() {
  return (
    <section className="section" id="how">
      <div className="container">
        <h2>How it works</h2>
        <p className="section-lead">
          Three steps between a confusing question and a solution you can
          explain to someone else.
        </p>
        <div className="how-list">
          {HOW.map((step, i) => (
            <div className="how-item" key={step.title}>
              <span className="how-num">STEP {i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Features() {
  return (
    <section className="section" id="features">
      <div className="container">
        <h2>Built to teach, not to shortcut</h2>
        <p className="section-lead">
          The product principle: never prioritise getting the answer over
          helping you understand how to arrive at it.
        </p>
        <div>
          {FEATURES.map((f) => (
            <div className="feature-row" key={f.term}>
              <p className="feature-term">{f.term}</p>
              <p className="feature-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Subjects() {
  return (
    <section className="section" id="subjects">
      <div className="container">
        <h2>Topics it can walk through</h2>
        <p className="section-lead">
          From first equations to calculus — every topic gets the same
          treatment: numbered steps, a reason under each, and the concept
          worth remembering.
        </p>
        <div className="subject-grid">
          {SUBJECTS.map((s) => (
            <div className="subject-card" key={s.name}>
              <p className="subject-name">{s.name}</p>
              <p className="subject-eg">{s.eg}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Compare() {
  const mark = (v: string | boolean) =>
    v === true ? (
      <span className="cmp-yes" aria-label="Yes">
        ✓
      </span>
    ) : v === false ? (
      <span className="cmp-no" aria-label="No">
        —
      </span>
    ) : (
      <span className="cmp-text">{v}</span>
    )

  return (
    <section className="section" id="compare">
      <div className="container">
        <h2>Calcstep vs answer-only apps</h2>
        <p className="section-lead">
          Most tools stop at the number. The working, the reasons, and the
          follow-up conversation are the whole point here.
        </p>
        <div className="cmp-wrap">
          <table className="cmp">
            <thead>
              <tr>
                <th scope="col">What you get</th>
                <th scope="col">Calcstep</th>
                <th scope="col">Answer-only apps</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((r) => (
                <tr key={r.row}>
                  <td>{r.row}</td>
                  <td>{mark(r.us)}</td>
                  <td>{mark(r.them)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

function Audience() {
  return (
    <section className="section" id="audience">
      <div className="container">
        <h2>Who it is for</h2>
        <p className="section-lead">
          Three groups, one behaviour: read the working until it clicks, then
          try the next one unaided.
        </p>
        <div className="audience-grid">
          {AUDIENCE.map((a) => (
            <div className="audience-card" key={a.title}>
              <span className="audience-tag">{a.tag}</span>
              <h3>{a.title}</h3>
              <p>{a.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Pricing() {
  return (
    <section className="section" id="pricing">
      <div className="container">
        <h2>Simple pricing</h2>
        <p className="section-lead">
          Start free. Upgrade only if you want unlimited questions and saved
          history.
        </p>
        <div className="pricing-grid">
          {TIERS.map((tier) => (
            <div
              className={`tier${tier.featured ? ' tier-featured' : ''}`}
              key={tier.name}
            >
              <h3>{tier.name}</h3>
              <p className="tier-price">
                {tier.price}
                <span>{tier.period}</span>
              </p>
              <p className="tier-note">{tier.note}</p>
              <ul>
                {tier.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <a
                className={`btn ${tier.featured ? 'btn-primary' : 'btn-ghost'}`}
                href="#"
              >
                {tier.cta}
              </a>
            </div>
          ))}
        </div>
        <p className="pricing-note">
          Payments arrive with launch. During the beta every account gets Pro
          features free.
        </p>
      </div>
    </section>
  )
}

function Faq() {
  return (
    <section className="section" id="faq">
      <div className="container container-narrow">
        <h2>Questions, answered</h2>
        <p className="section-lead">
          The things people ask before they trust a maths tool with their
          homework.
        </p>
        <div className="faq-list">
          {FAQ.map((item) => (
            <details className="faq-item" key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function CtaBand() {
  return (
    <section className="section" id="start">
      <div className="container">
        <div className="cta-band">
          <div>
            <h2>Try a question you are stuck on.</h2>
            <p>
              Five free questions a day, no card, no install — confirm what we
              read, then learn the working.
            </p>
          </div>
          <div className="cta-actions">
            <a className="btn btn-primary" href="#pricing">
              Start free
            </a>
            <a className="btn btn-ghost btn-on-dark" href="#how">
              See how it works
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <a className="brand" href="/">
            <Logo />
            Calcstep
          </a>
          <p className="footer-tag">Learn the steps, not just the answer.</p>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <a href="/#how">How it works</a>
          <a href="/#features">Features</a>
          <a href="/#subjects">Topics</a>
          <a href="/#pricing">Pricing</a>
          <a href="/#faq">FAQ</a>
          <a href="/login">Log in</a>
          <a href="/signup">Sign up</a>
          <a href="/terms">Terms</a>
          <a href="/privacy">Privacy</a>
          <a href="https://github.com/Omonire/Maths_App">GitHub</a>
        </nav>
        <p className="footer-copy">© 2026 Calcstep · Learn the steps</p>
      </div>
    </footer>
  )
}

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Principles />
        <How />
        <Subjects />
        <Features />
        <Compare />
        <Audience />
        <Pricing />
        <Faq />
        <CtaBand />
      </main>
      <Footer />
    </>
  )
}
