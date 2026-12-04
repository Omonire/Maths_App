import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Nav, Footer } from '../App'
import {
  ApiError,
  apiGet,
  apiPost,
  clearSession,
  getSessionToken,
} from '../lib/api'

type User = { name: string; email: string }
type StoredQuestion = {
  id: string
  question: string
  created: string
}

const FREE_LIMIT = 5

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

function readStreak(): number {
  const last = localStorage.getItem('calcstep.streakLast')
  const count = Number(localStorage.getItem('calcstep.streak') || '0')
  const today = todayKey()
  if (last === today) return count || 1
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  const next = last === yesterday ? count + 1 : 1
  localStorage.setItem('calcstep.streak', String(next))
  localStorage.setItem('calcstep.streakLast', today)
  return next
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function Stat({
  label,
  value,
  note,
}: {
  label: string
  value: string
  note: string
}) {
  return (
    <div className="stat-card">
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
      <p className="stat-note">{note}</p>
    </div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [token] = useState(() => getSessionToken())
  const [status, setStatus] = useState<'checking' | 'authed' | 'denied'>(() =>
    token ? 'checking' : 'denied',
  )
  const [user, setUser] = useState<User | null>(null)
  const [questions, setQuestions] = useState<StoredQuestion[]>([])
  const [notice, setNotice] = useState('')
  const [draft, setDraft] = useState('')
  const [asking, setAsking] = useState(false)
  const [askError, setAskError] = useState('')
  const [streak] = useState(() => readStreak())

  useEffect(() => {
    if (!token) return
    let cancelled = false
    ;(async () => {
      try {
        const me = await apiGet<User>('/api/auth/me', token)
        if (cancelled) return
        setUser(me)
        setStatus('authed')
        try {
          const res = await apiGet<{ questions: StoredQuestion[] }>(
            '/api/questions',
            token,
          )
          if (!cancelled) setQuestions(res.questions)
        } catch {
          /* history is non-critical */
        }
      } catch (err) {
        if (cancelled) return
        if (err instanceof ApiError && /unauthorized/i.test(err.message)) {
          clearSession()
          setStatus('denied')
          return
        }
        const fallbackName = localStorage.getItem('calcstep.name')
        if (fallbackName) {
          setUser({
            name: fallbackName,
            email: localStorage.getItem('calcstep.email') ?? '',
          })
          setStatus('authed')
          setNotice(err instanceof ApiError ? err.message : 'Offline mode.')
        } else {
          setStatus('denied')
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token])

  function signOut() {
    clearSession()
    navigate('/login', { replace: true })
  }

  async function ask(e: FormEvent) {
    e.preventDefault()
    const token = getSessionToken()
    const question = draft.trim()
    setAskError('')
    if (!token) {
      navigate('/login')
      return
    }
    if (!question) {
      setAskError('Write the question first.')
      return
    }
    if (questions.length >= FREE_LIMIT) {
      setAskError('Free limit reached today — upgrade to Pro for unlimited.')
      return
    }
    setAsking(true)
    try {
      const item = await apiPost<StoredQuestion>(
        '/api/questions',
        { question },
        token,
      )
      setQuestions((prev) => [item, ...prev])
      setDraft('')
    } catch (err) {
      setAskError(err instanceof ApiError ? err.message : 'Something went wrong.')
    } finally {
      setAsking(false)
    }
  }

  if (status === 'checking') {
    return (
      <>
        <Nav />
        <main className="auth-main">
          <p className="dash-loading">Checking your session…</p>
        </main>
        <Footer />
      </>
    )
  }

  if (status === 'denied') {
    return <Navigate to="/login" replace />
  }

  const usedToday = questions.filter(
    (q) => q.created.slice(0, 10) === todayKey(),
  ).length

  return (
    <>
      <Nav />
      <main className="dash">
        <div className="container">
          <div className="dash-head">
            <div>
              <p className="dash-kicker">Dashboard</p>
              <h1>Welcome back, {user?.name ?? 'there'}.</h1>
              <p className="dash-sub">{user?.email}</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={signOut}>
              Sign out
            </button>
          </div>

          {notice && (
            <p className="dash-notice" role="status">
              {notice}
            </p>
          )}

          <div className="dash-stats">
            <Stat
              label="Questions today"
              value={`${usedToday} / ${FREE_LIMIT}`}
              note="Free plan resets at midnight"
            />
            <Stat
              label="Day streak"
              value={String(streak)}
              note="Consecutive days opened"
            />
            <Stat
              label="Saved total"
              value={String(questions.length)}
              note="Stored on your account"
            />
            <Stat label="Plan" value="Free" note="Pro free during beta" />
          </div>

          <div className="dash-grid">
            <section className="ask-card">
              <h2>Ask a question</h2>
              <p className="ask-sub">
                Type the question as it appears in your book — it is saved to
                your account so you can return to it.
              </p>
              <form onSubmit={ask} noValidate>
                <textarea
                  className="ask-input"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="e.g. Solve 2x + 5 = 17"
                  rows={4}
                  maxLength={2000}
                />
                {askError && (
                  <p className="auth-error" role="alert">
                    {askError}
                  </p>
                )}
                <button
                  className="btn btn-primary ask-submit"
                  type="submit"
                  disabled={asking}
                >
                  {asking ? 'Saving…' : 'Save question'}
                </button>
              </form>
            </section>

            <aside className="pro-card">
              <span className="pro-badge">Beta</span>
              <h2>Everything is Pro, free until launch.</h2>
              <p>
                Unlimited questions, advanced explanations, and saved history —
                £7/month when payments arrive. Nothing to do now.
              </p>
              <a className="btn btn-ghost" href="/#pricing">
                See pricing
              </a>
            </aside>
          </div>

          <section className="recent">
            <div className="recent-head">
              <h2>Recent questions</h2>
              <span className="recent-count">{questions.length} saved</span>
            </div>
            {questions.length === 0 ? (
              <div className="recent-empty">
                <p>Nothing here yet.</p>
                <p className="recent-empty-sub">
                  Save your first question above and it will show up here.
                </p>
              </div>
            ) : (
              <ul className="recent-list">
                {questions.map((q) => (
                  <li className="recent-item" key={q.id}>
                    <span className="recent-time">{timeAgo(q.created)}</span>
                    <span className="recent-q">{q.question}</span>
                    <span className="recent-id">#{q.id}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}
