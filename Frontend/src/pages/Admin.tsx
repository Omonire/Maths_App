import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Nav, Footer } from '../App'
import {
  ApiError,
  apiGet,
  clearSession,
  getSessionToken,
} from '../lib/api'

type Stats = {
  users: number
  admins: number
  questions_total: number
  questions_today: number
  active_users: number
}
type AdminUser = {
  email: string
  name: string
  is_admin: boolean
  created: string
  questions: number
}

export default function Admin() {
  const navigate = useNavigate()
  const [token] = useState(() => getSessionToken())
  const [status, setStatus] = useState<'checking' | 'ok' | 'denied'>(() =>
    token ? 'checking' : 'denied',
  )
  const [stats, setStats] = useState<Stats | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    let cancelled = false
    ;(async () => {
      try {
        const me = await apiGet<{ is_admin?: boolean }>(
          '/api/auth/me',
          token,
        )
        if (cancelled) return
        if (!me.is_admin) {
          setStatus('denied')
          return
        }
        const [s, u] = await Promise.all([
          apiGet<Stats>('/api/admin/stats', token),
          apiGet<{ users: AdminUser[] }>('/api/admin/users', token),
        ])
        if (cancelled) return
        setStats(s)
        setUsers(u.users)
        setStatus('ok')
      } catch (err) {
        if (cancelled) return
        if (err instanceof ApiError && /unauthorized/i.test(err.message)) {
          clearSession()
          setStatus('denied')
          return
        }
        setError(err instanceof ApiError ? err.message : 'Failed to load.')
        setStatus('ok')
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

  if (status === 'checking') {
    return (
      <>
        <Nav />
        <main className="auth-main">
          <p className="dash-loading">Checking admin access…</p>
        </main>
        <Footer />
      </>
    )
  }

  if (status === 'denied') {
    return <Navigate to="/" replace />
  }

  return (
    <>
      <Nav />
      <main className="dash">
        <div className="container">
          <div className="dash-head">
            <div>
              <p className="dash-kicker">Admin</p>
              <h1>Control room</h1>
              <p className="dash-sub">Calcstep production overview</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={signOut}>
              Sign out
            </button>
          </div>

          {error && (
            <p className="dash-notice" role="alert">
              {error}
            </p>
          )}

          <div className="dash-stats">
            <div className="stat-card">
              <p className="stat-label">Users</p>
              <p className="stat-value">{stats?.users ?? '—'}</p>
              <p className="stat-note">{stats?.admins ?? 0} admin(s)</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Questions today</p>
              <p className="stat-value">{stats?.questions_today ?? '—'}</p>
              <p className="stat-note">UTC day</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Questions total</p>
              <p className="stat-value">{stats?.questions_total ?? '—'}</p>
              <p className="stat-note">All accounts</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Active users</p>
              <p className="stat-value">{stats?.active_users ?? '—'}</p>
              <p className="stat-note">With saved questions</p>
            </div>
          </div>

          <section className="recent">
            <div className="recent-head">
              <h2>Users</h2>
              <span className="recent-count">{users.length} total</span>
            </div>
            {users.length === 0 ? (
              <div className="recent-empty">
                <p>No users yet.</p>
              </div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Questions</th>
                      <th>Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.email}>
                        <td>{u.name}</td>
                        <td className="admin-email">{u.email}</td>
                        <td>
                          <span
                            className={`admin-role${u.is_admin ? ' admin' : ''}`}
                          >
                            {u.is_admin ? 'Admin' : 'Member'}
                          </span>
                        </td>
                        <td>{u.questions}</td>
                        <td className="admin-date">
                          {u.created ? u.created.slice(0, 10) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}
