const API_BASE = (
  (import.meta.env.VITE_API_URL as string | undefined) ??
  'https://backend-self-mu-36.vercel.app'
).replace(/\/+$/, '')

export class ApiError extends Error {}

async function request<T>(
  path: string,
  options: { method: 'GET' | 'POST'; body?: unknown; token?: string },
): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: options.method,
      headers: {
        'Content-Type': 'application/json',
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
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

export function apiGet<T>(path: string, token?: string): Promise<T> {
  return request<T>(path, { method: 'GET', token })
}

export function apiPost<T>(path: string, body: unknown, token?: string): Promise<T> {
  return request<T>(path, { method: 'POST', body, token })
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

export function getSessionToken(): string | null {
  return localStorage.getItem('calcstep.token')
}
