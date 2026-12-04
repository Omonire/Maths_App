import { useState, type FormEvent, type ReactNode } from 'react'
import { Nav, Footer } from '../App'
import { ApiError, apiPost, saveSession } from '../lib/api'

function Tick() {
  return (
    <svg width="22" height="22" viewBox="0 0 18 18" aria-hidden="true">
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
  )
}

function AuthShell({
  title,
  sub,
  children,
  alt,
}: {
  title: string
  sub: string
  children: ReactNode
  alt: ReactNode
}) {
  return (
    <>
      <Nav />
      <main className="auth-main">
        <div className="auth-card">
          <p className="auth-kicker">Calcstep account</p>
          <h1 className="auth-title">{title}</h1>
          <p className="auth-sub">{sub}</p>
          {children}
          <p className="auth-alt">{alt}</p>
        </div>
      </main>
      <Footer />
    </>
  )
}

function Field({
  label,
  id,
  type,
  value,
  onChange,
  autoComplete,
  placeholder,
}: {
  label: string
  id: string
  type: string
  value: string
  onChange: (v: string) => void
  autoComplete: string
  placeholder?: string
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
      />
    </div>
  )
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function Success({ heading, note }: { heading: string; note: string }) {
  return (
    <div className="auth-success" role="status">
      <div className="auth-success-row">
        <Tick />
        <p className="auth-success-head">{heading}</p>
      </div>
      <p className="auth-success-note">{note}</p>
      <div className="auth-success-actions">
        <a className="btn btn-primary" href="/dashboard">
          Open dashboard
        </a>
        <a className="btn btn-ghost" href="/">
          Back to home
        </a>
      </div>
    </div>
  )
}

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!EMAIL_RE.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setBusy(true)
    try {
      const data = await apiPost<{ token: string; name: string; email: string }>(
        '/api/auth/login',
        { email, password },
      )
      saveSession(data)
      setDone(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      sub="Sign in to keep your question history and follow-up threads."
      alt={
        <>
          New here? <a href="/signup">Create an account</a>
        </>
      }
    >
      {done ? (
        <Success
          heading="Signed in"
          note={`Session saved for ${email} — token stored locally, valid for 7 days.`}
        />
      ) : (
        <form className="auth-form" onSubmit={submit} noValidate>
          <Field
            label="Email"
            id="email"
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="email"
            placeholder="you@university.edu"
          />
          <Field
            label="Password"
            id="password"
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            placeholder="At least 8 characters"
          />
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="btn btn-primary auth-submit"
            type="submit"
            disabled={busy}
          >
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="auth-note">
            Beta: five free questions a day, no card required.
          </p>
        </form>
      )}
    </AuthShell>
  )
}

export function Signup() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (name.trim().length < 2) {
      setError('Enter your name.')
      return
    }
    if (!EMAIL_RE.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setBusy(true)
    try {
      const data = await apiPost<{ token: string; name: string; email: string }>(
        '/api/auth/register',
        { name: name.trim(), email, password },
      )
      saveSession(data)
      setDone(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Create your account"
      sub="Five free questions a day. Photo or typed input. No card, no install."
      alt={
        <>
          Already have an account? <a href="/login">Sign in</a>
        </>
      }
    >
      {done ? (
        <Success
          heading="Account created"
          note={`Signed in as ${email} — your session is saved on this device.`}
        />
      ) : (
        <form className="auth-form" onSubmit={submit} noValidate>
          <Field
            label="Name"
            id="name"
            type="text"
            value={name}
            onChange={setName}
            autoComplete="name"
            placeholder="Ada Obi"
          />
          <Field
            label="Email"
            id="email"
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="email"
            placeholder="you@university.edu"
          />
          <Field
            label="Password"
            id="password"
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            placeholder="At least 8 characters"
          />
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="btn btn-primary auth-submit"
            type="submit"
            disabled={busy}
          >
            {busy ? 'Creating account…' : 'Create account'}
          </button>
          <p className="auth-note">
            By continuing you agree to learn the steps, not just the answer.
          </p>
        </form>
      )}
    </AuthShell>
  )
}
