import { clearUserStorage, migrateLegacyStorage } from '../utils/storage'

const USER_KEY = 'offerpilot_auth_user'

interface AuthUser {
  id: string
  username: string
}

interface AuthResponse {
  user: AuthUser
}

export function getUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function isAuthenticated(): boolean {
  return !!getUser()
}

export function clearAuthUser(): void {
  localStorage.removeItem(USER_KEY)
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export async function login(username: string, password: string): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password }),
  })

  const json = await res.json()
  if (!res.ok || !json.success) {
    throw new Error(json.message || '登录失败')
  }

  const data = json.data as AuthResponse
  storeAuthUser(data.user)
  return data
}

export async function register(username: string, password: string): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password }),
  })

  const json = await res.json()
  if (!res.ok || !json.success) {
    throw new Error(json.message || '注册失败')
  }

  const data = json.data as AuthResponse
  storeAuthUser(data.user)
  return data
}

function storeAuthUser(user: AuthUser): void {
  if (getUser()?.id === user.id && localStorage.getItem('offerpilot_token')) {
    try {
      migrateLegacyStorage(user.id)
    } catch {
      // Local cache migration must not block sign-in.
    }
  }
  localStorage.removeItem('offerpilot_token')
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function reportUnauthorized(response: Response): void {
  if (response.status !== 401) return
  const previousUser = getUser()
  if (previousUser && localStorage.getItem('offerpilot_token')) {
    try {
      migrateLegacyStorage(previousUser.id)
    } catch {
      // Leave the legacy cache available if storage is temporarily full.
    }
    localStorage.removeItem('offerpilot_token')
  }
  clearAuthUser()
  window.dispatchEvent(new Event('offerpilot:unauthorized'))
}

export async function logout(): Promise<void> {
  const response = await fetch(`${API_BASE}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  })
  if (!response.ok) throw new Error('退出失败，请稍后重试')
  localStorage.removeItem('offerpilot_token')
  clearAuthUser()
}

async function accountRequest(path: string, body: Record<string, string>): Promise<void> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  })
  const json = await res.json()
  if (!res.ok || !json.success) throw new Error(json.message || '账号操作失败')
}

export function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return accountRequest('/api/auth/password', { currentPassword, newPassword })
}

export async function deleteAccount(password: string): Promise<void> {
  const user = getUser()
  if (!user) throw new Error('请重新登录后再试')
  const res = await fetch(`${API_BASE}/api/auth/account`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ password }),
  })
  const json = await res.json()
  if (!res.ok || !json.success) throw new Error(json.message || '账号删除失败')
  clearUserStorage(user.id)
  clearAuthUser()
}
