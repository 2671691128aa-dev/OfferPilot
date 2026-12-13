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

const AUTH_UNAVAILABLE = '账号服务暂时不可用，请稍后重试'

async function accountRequest<T = void>(
  path: string,
  body: Record<string, string>,
  fallbackMessage: string,
  method: 'POST' | 'DELETE' = 'POST',
): Promise<T | undefined> {
  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('无法连接账号服务，请检查网络后重试')
  }

  let result: { success?: unknown; message?: unknown; data?: T } | null
  try {
    result = await response.json()
  } catch {
    throw new Error(AUTH_UNAVAILABLE)
  }
  if (typeof result?.success !== 'boolean') throw new Error(AUTH_UNAVAILABLE)
  if (!response.ok || !result.success) {
    const message = typeof result.message === 'string' ? result.message : ''
    throw new Error(message || fallbackMessage)
  }
  return result.data
}

async function authenticate(
  path: string,
  username: string,
  password: string,
  fallbackMessage: string,
): Promise<AuthResponse> {
  const data = await accountRequest<AuthResponse>(path, { username, password }, fallbackMessage)
  if (!data?.user || typeof data.user.id !== 'string' || typeof data.user.username !== 'string') {
    throw new Error(AUTH_UNAVAILABLE)
  }
  storeAuthUser(data.user)
  return data
}

export function login(username: string, password: string): Promise<AuthResponse> {
  return authenticate('/api/auth/login', username, password, '登录失败')
}

export function register(username: string, password: string): Promise<AuthResponse> {
  return authenticate('/api/auth/register', username, password, '注册失败')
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

export function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return accountRequest('/api/auth/password', { currentPassword, newPassword }, '账号操作失败')
}

export async function deleteAccount(password: string): Promise<void> {
  const user = getUser()
  if (!user) throw new Error('请重新登录后再试')
  await accountRequest('/api/auth/account', { password }, '账号删除失败', 'DELETE')
  clearUserStorage(user.id)
  clearAuthUser()
}
