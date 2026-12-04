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

function Nav() {
  return (
    <header className="nav">
      <div className="container nav-inner">
        <a className="brand" href="#">
          <Logo />
          Stepwise
        </a>
        <nav className="nav-links" aria-label="Main">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#pricing">Pricing</a>
          <a className="btn btn-primary btn-sm" href="#pricing">
            Try it free
          </a>
        </nav>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <section className="container hero">
      <div>
        <h1>Learn the steps, not just the answer.</h1>
        <p className="hero-sub">
          Photograph or type a maths question. Stepwise reads it, lets you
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

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <a className="brand" href="#">
            <Logo />
            Stepwise
          </a>
          <p className="footer-tag">Learn the steps, not just the answer.</p>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#pricing">Pricing</a>
          <a href="https://github.com/Omonire/Maths_App">GitHub</a>
        </nav>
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
        <How />
        <Features />
        <Pricing />
      </main>
      <Footer />
    </>
  )
}
