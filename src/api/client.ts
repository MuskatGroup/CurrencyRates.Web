export type CurrencyRate = {
  currencyId: string
  name: string
  rate: number
}

const TOKEN_KEY = 'currencyrates.token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { title?: string; errors?: string[] }
    if (body.errors?.length) {
      return body.errors.join('; ')
    }
    if (body.title) {
      return body.title
    }
  } catch {
    // ignore non-JSON
  }
  return `HTTP ${response.status}`
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  auth = false,
): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  if (auth) {
    const token = getToken()
    if (!token) {
      throw new Error('Not authenticated')
    }
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(path, { ...init, headers })
  if (!response.ok) {
    throw new Error(await readError(response))
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export function register(name: string, password: string) {
  return request<{ id: string }>('/api/users/register', {
    method: 'POST',
    body: JSON.stringify({ name, password }),
  })
}

export async function login(name: string, password: string) {
  const result = await request<{ token: string }>('/api/users/login', {
    method: 'POST',
    body: JSON.stringify({ name, password }),
  })
  setToken(result.token)
  return result
}

export async function logout() {
  try {
    await request<void>('/api/users/logout', { method: 'POST' }, true)
  } finally {
    setToken(null)
  }
}

export function getRates() {
  return request<CurrencyRate[]>('/api/finance/rates', { method: 'GET' }, true)
}

export function addFavorite(currencyId: string) {
  return request<void>(
    `/api/finance/favorites/${encodeURIComponent(currencyId)}`,
    { method: 'POST' },
    true,
  )
}

export function removeFavorite(currencyId: string) {
  return request<void>(
    `/api/finance/favorites/${encodeURIComponent(currencyId)}`,
    { method: 'DELETE' },
    true,
  )
}
