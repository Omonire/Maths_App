import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import katex from 'katex'
import 'katex/dist/katex.min.css'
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
type Step = { title: string; detail: string }
type Solution = { question: string; steps: Step[] }

interface PuterGlobal {
  ai?: {
    chat: (prompt: string, media?: unknown, opts?: unknown) => Promise<unknown>
  }
}

declare global {
  interface Window {
    puter?: PuterGlobal
  }
}

const FREE_LIMIT = 5
const AI_MODEL = 'google/gemini-3.8-flash'
const AI_MODEL_FALLBACK = 'gpt-6-luna'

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

function buildPrompt(typed: string) {
  return [
    'You are Calcstep, a maths tutor that solves questions step by step.',
    typed
      ? `Question:\n${typed}`
      : 'Read the maths question in the attached image.',
    'ONLY answer maths questions: arithmetic, algebra, geometry, trigonometry, calculus, statistics, probability, word problems, graphs, measurements.',
    'If the content is not a maths question, return ONLY this and nothing else: {"error":"Calcstep only solves maths questions. Try a maths question instead."}',
    'Return ONLY strict JSON with this shape, no markdown fences, no commentary:',
    '{"question":"the question transcribed exactly","steps":[{"title":"short name of the move","detail":"plain-text explanation of what we do and why, clear for a student"}]}',
    'Rules: 2 to 6 steps, school method, each detail explains the reason behind the move.',
    'Formatting rules: plain text only — no markdown, no # symbols, no * symbols, no bullet characters, no headings, no code blocks. Just normal sentences.',
    'Write every maths expression in LaTeX wrapped in single $ signs, e.g. $10^x$, $x^2 + 1$, $\\frac{a}{b}$, $\\sqrt{x}$, $2x + 5 = 17$.',
  ].join('\n\n')
}

function MathExpr({
  expr,
  display = false,
}: {
  expr: string
  display?: boolean
}) {
  let html: string | null = null
  try {
    html = katex.renderToString(expr, {
      throwOnError: false,
      displayMode: display,
    })
  } catch {
    html = null
  }
  if (html === null) return <span>{expr}</span>
  return <span dangerouslySetInnerHTML={{ __html: html }} />
}

function RichText({ text }: { text: string }): ReactNode {
  const out: ReactNode[] = []
  const parts = text.split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g)
  parts.forEach((part, i) => {
    if (!part) return
    if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
      out.push(<MathExpr key={i} expr={part.slice(2, -2)} display />)
      return
    }
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      out.push(<MathExpr key={i} expr={part.slice(1, -1)} />)
      return
    }
    // auto-wrap bare caret math like 10^x or x^{n} outside $...$
    const wrapped = part.replace(
      /(^|[^$\\])(\d+|[a-zA-Z])\^(\{[^{}]+\}|[a-zA-Z0-9]+)/g,
      (_m, pre: string, base: string, exp: string) =>
        `${pre}$${base}^${exp}$`,
    )
    wrapped.split(/(\$[^$]+\$)/g).forEach((seg, j) => {
      if (!seg) return
      if (seg.startsWith('$') && seg.endsWith('$') && seg.length > 2) {
        out.push(<MathExpr key={`${i}-${j}`} expr={seg.slice(1, -1)} />)
      } else {
        out.push(<span key={`${i}-${j}`}>{seg}</span>)
      }
    })
  })
  return <>{out}</>
}

function cleanText(s: string): string {
  return s
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/\*(?!\s)(.+?)(?<!\s)\*/g, '$1')
    .replace(/`(.+?)`/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '• ')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function responseText(raw: unknown): string {
  if (typeof raw === 'string') return raw
  if (raw && typeof raw === 'object') {
    const msg = (raw as { message?: { content?: unknown } }).message
    const content = msg?.content
    if (typeof content === 'string') return content
    if (Array.isArray(content)) {
      return content
        .map((part) => (part as { text?: string }).text ?? '')
        .join('')
    }
  }
  return ''
}

function parseSolution(raw: unknown): Solution {
  let text = responseText(raw).trim()
  if (!text) throw new Error('The AI returned nothing — try again.')
  text = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start >= 0 && end > start) text = text.slice(start, end + 1)

  let data: {
    question?: unknown
    steps?: unknown
    error?: unknown
  }
  try {
    data = JSON.parse(text) as typeof data
  } catch {
    const lines = text
      .split(/\n+/)
      .map((line) => cleanText(line))
      .filter(Boolean)
    if (lines.length === 0) throw new Error('Could not read that question.')
    return {
      question: lines[0],
      steps: lines.slice(1, 7).map((line, i) => ({
        title: `Step ${i + 1}`,
        detail: line,
      })),
    }
  }
  if (typeof data.error === 'string' && data.error) {
    throw new Error(data.error)
  }
  const rawSteps = Array.isArray(data.steps) ? data.steps : []
  const steps: Step[] = rawSteps.map((s) => {
    if (typeof s === 'string')
      return { title: cleanText(s), detail: '' }
    const o = s as { title?: unknown; detail?: unknown; why?: unknown }
    return {
      title: cleanText(typeof o.title === 'string' ? o.title : 'Step'),
      detail: cleanText(
        typeof o.detail === 'string'
          ? o.detail
          : typeof o.why === 'string'
            ? o.why
            : '',
      ),
    }
  })
  if (steps.length === 0) throw new Error('No steps came back — try again.')
  return {
    question:
      typeof data.question === 'string' ? cleanText(data.question) : '',
    steps,
  }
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
  const [streak] = useState(() => readStreak())

  const [mode, setMode] = useState<'snapshot' | 'type'>('snapshot')
  const [draft, setDraft] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [askError, setAskError] = useState('')
  const [asking, setAsking] = useState(false)
  const [explaining, setExplaining] = useState(false)
  const [solution, setSolution] = useState<Solution | null>(null)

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

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  function signOut() {
    clearSession()
    navigate('/login', { replace: true })
  }

  function usedToday() {
    return questions.filter((q) => q.created.slice(0, 10) === todayKey()).length
  }

  function pickFile(file: File | null) {
    setAskError('')
    if (preview) URL.revokeObjectURL(preview)
    setImageFile(file)
    setPreview(file ? URL.createObjectURL(file) : '')
  }

  function clearImage() {
    pickFile(null)
    setSolution(null)
  }

  async function saveToHistory(question: string) {
    const tok = getSessionToken()
    if (!tok || !question) return
    try {
      const item = await apiPost<StoredQuestion>(
        '/api/questions',
        { question },
        tok,
      )
      setQuestions((prev) => [item, ...prev])
    } catch {
      /* history is non-critical after a successful explain */
    }
  }

  async function saveOnly() {
    const question = draft.trim()
    setAskError('')
    if (!getSessionToken()) {
      navigate('/login')
      return
    }
    if (!question) {
      setAskError('Write the question first.')
      return
    }
    if (usedToday() >= FREE_LIMIT) {
      setAskError('Free limit reached today — upgrade to Pro for unlimited.')
      return
    }
    setAsking(true)
    try {
      const tok = getSessionToken() as string
      const item = await apiPost<StoredQuestion>(
        '/api/questions',
        { question },
        tok,
      )
      setQuestions((prev) => [item, ...prev])
      setDraft('')
    } catch (err) {
      setAskError(err instanceof ApiError ? err.message : 'Something went wrong.')
    } finally {
      setAsking(false)
    }
  }

  async function explain() {
    const typed = draft.trim()
    setAskError('')
    if (!getSessionToken()) {
      navigate('/login')
      return
    }
    if (mode === 'snapshot' && !imageFile) {
      setAskError('Add a photo of the question first.')
      return
    }
    if (mode === 'type' && !typed) {
      setAskError('Write the question first.')
      return
    }
    if (usedToday() >= FREE_LIMIT) {
      setAskError('Free limit reached today — upgrade to Pro for unlimited.')
      return
    }
    const puterGlobal = window.puter
    if (!puterGlobal?.ai?.chat) {
      setAskError('Calcstep AI is still loading — refresh the page and try again.')
      return
    }

    setExplaining(true)
    setSolution(null)
    try {
      const prompt = buildPrompt(mode === 'type' ? typed : '')
      let raw: unknown
      try {
        raw =
          mode === 'snapshot' && imageFile
            ? await puterGlobal.ai.chat(prompt, imageFile, { model: AI_MODEL })
            : await puterGlobal.ai.chat(prompt, { model: AI_MODEL })
      } catch {
        raw =
          mode === 'snapshot' && imageFile
            ? await puterGlobal.ai.chat(prompt, imageFile, {
                model: AI_MODEL_FALLBACK,
              })
            : await puterGlobal.ai.chat(prompt, { model: AI_MODEL_FALLBACK })
      }
      const parsed = parseSolution(raw)
      setSolution(parsed)
      const questionText = parsed.question || typed
      if (questionText && usedToday() < FREE_LIMIT) {
        await saveToHistory(questionText)
      }
      if (mode === 'type') setDraft('')
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Could not reach the AI — check your connection and try again.'
      setAskError(message)
    } finally {
      setExplaining(false)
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

  const used = usedToday()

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
              value={`${used} / ${FREE_LIMIT}`}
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
              <h2>Solve a question</h2>
              <p className="ask-sub">
                Snap a photo of any question — Calcstep reads it and teaches
                every step, with the reason under each.
              </p>

              <div className="mode-toggle" role="tablist" aria-label="Input mode">
                <button
                  type="button"
                  className={`mode-btn${mode === 'snapshot' ? ' active' : ''}`}
                  onClick={() => setMode('snapshot')}
                  aria-pressed={mode === 'snapshot'}
                >
                  Snapshot
                </button>
                <button
                  type="button"
                  className={`mode-btn${mode === 'type' ? ' active' : ''}`}
                  onClick={() => setMode('type')}
                  aria-pressed={mode === 'type'}
                >
                  Type
                </button>
              </div>

              {mode === 'snapshot' ? (
                <div className="snap-zone">
                  {preview ? (
                    <>
                      <img
                        className="snap-preview"
                        src={preview}
                        alt="Your question snapshot"
                      />
                      <div className="snap-actions">
                        <label className="btn btn-ghost btn-sm snap-retake">
                          Replace photo
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            hidden
                            onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                          />
                        </label>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={clearImage}
                        >
                          Remove
                        </button>
                      </div>
                    </>
                  ) : (
                    <label className="snap-picker">
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        hidden
                        onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                      />
                      <span className="snap-title">Snapshot the question</span>
                      <span className="snap-hint">
                        Use your camera or upload a photo — handwriting, printed
                        pages, screenshots
                      </span>
                    </label>
                  )}
                </div>
              ) : (
                <textarea
                  className="ask-input"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="e.g. Solve 2x + 5 = 17"
                  rows={4}
                  maxLength={2000}
                />
              )}

              {askError && (
                <p className="auth-error" role="alert">
                  {askError}
                </p>
              )}

              <div className="ask-actions">
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={explain}
                  disabled={
                    explaining ||
                    asking ||
                    (mode === 'snapshot' && !imageFile) ||
                    (mode === 'type' && !draft.trim())
                  }
                >
                  {explaining ? 'Reading your question…' : 'Explain step by step'}
                </button>
                {mode === 'type' && (
                  <button
                    className="btn btn-ghost"
                    type="button"
                    onClick={saveOnly}
                    disabled={asking || explaining}
                  >
                    {asking ? 'Saving…' : 'Save only'}
                  </button>
                )}
              </div>
              {explaining && (
                <p className="ask-working" role="status">
                  {mode === 'snapshot'
                    ? 'Reading your snapshot and building the steps…'
                    : 'Building the steps…'}
                </p>
              )}
            </section>

            <aside className="pro-card">
              <span className="pro-badge">Beta</span>
              <h2>Everything is Pro, free until launch.</h2>
              <p>
                Unlimited snapshots, advanced explanations, and saved history —
                £7/month when payments arrive. Nothing to do now.
              </p>
              <a className="btn btn-ghost" href="/#pricing">
                See pricing
              </a>
            </aside>
          </div>

          {solution && (
            <section className="solution" aria-live="polite">
              <div className="solution-head">
                <h2>
                  <RichText text={solution.question || 'Your solution'} />
                </h2>
                <span className="solution-badge">Step by step</span>
              </div>
              <ol className="solution-steps">
                {solution.steps.map((step, i) => (
                  <li className="solution-step" key={`${i}-${step.title}`}>
                    <span className="step-num">{i + 1}</span>
                    <div className="step-body">
                      <h3>
                        <RichText text={step.title} />
                      </h3>
                      <p>
                        <RichText text={step.detail} />
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="solution-foot">
                <p className="solution-note">
                  Saved to your history — return to it any time below.
                </p>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSolution(null)}
                >
                  Clear
                </button>
              </div>
            </section>
          )}

          <section className="recent">
            <div className="recent-head">
              <h2>Recent questions</h2>
              <span className="recent-count">{questions.length} saved</span>
            </div>
            {questions.length === 0 ? (
              <div className="recent-empty">
                <p>Nothing here yet.</p>
                <p className="recent-empty-sub">
                  Snapshot your first question above and it will show up here.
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
