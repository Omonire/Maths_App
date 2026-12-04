const API_BASE = (
  (import.meta.env.VITE_API_URL as string | undefined) ??
  'https://backend-self-mu-36.vercel.app'
).replace(/\/+$/, '')

export class ApiError extends Error {}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.')
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string }
  if (!res.ok) {
    throw new ApiError(data.error ?? 'Something went wrong. Try again.')
  }
  return data as T
}

type Session = { token: string; name: string; email: string }

export function saveSession(session: Session) {
  localStorage.setItem('calcstep.token', session.token)
  localStorage.setItem('calcstep.name', session.name)
  localStorage.setItem('calcstep.email', session.email)
}

export function clearSession() {
  localStorage.removeItem('calcstep.token')
  localStorage.removeItem('calcstep.name')
  localStorage.removeItem('calcstep.email')
}
