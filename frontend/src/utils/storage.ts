// ─── 通用安全 LocalStorage 工具类 ───

/** 存储 Key 常量 */
export const STORAGE_KEYS = {
  /** 表单草稿（防抖持久化） */
  FORM_DRAFT: 'offerpilot_form_draft',
} as const

const AUTH_USER_KEY = 'offerpilot_auth_user'

function storageKeyForCurrentUser(key: string): string {
  try {
    const rawUser = localStorage.getItem(AUTH_USER_KEY)
    const user = rawUser ? (JSON.parse(rawUser) as { id?: string }) : null
    if (user?.id) {
      const suffix = key.startsWith('offerpilot_') ? key.slice('offerpilot_'.length) : key
      return `offerpilot_${user.id}_${suffix}`
    }
  } catch {
    // Fall back to legacy keys until a valid account is available.
  }
  return key
}

/** Move pre-account local data into the first signed-in user's namespace. */
export function migrateLegacyStorage(userId: string): void {
  const legacyKeys = [
    'offerpilot_user',
    'offerpilot_template',
    'offerpilot_versions',
    STORAGE_KEYS.FORM_DRAFT,
  ]

  for (const legacyKey of legacyKeys) {
    const suffix = legacyKey.slice('offerpilot_'.length)
    const userKey = `offerpilot_${userId}_${suffix}`
    if (localStorage.getItem(userKey) === null) {
      const legacyValue = localStorage.getItem(legacyKey)
      if (legacyValue !== null) localStorage.setItem(userKey, legacyValue)
    }
    localStorage.removeItem(legacyKey)
  }
}

export function clearUserStorage(userId: string): void {
  const prefix = `offerpilot_${userId}_`
  for (let index = localStorage.length - 1; index >= 0; index -= 1) {
    const key = localStorage.key(index)
    if (key?.startsWith(prefix)) localStorage.removeItem(key)
  }
}

/**
 * 安全读取 localStorage 数据
 * 使用 try-catch 处理 JSON.parse 异常，防止用户手动篡改 localStorage 导致页面崩溃
 *
 * @param key - 存储键名
 * @returns 解析后的数据，解析失败或不存在时返回 null
 */
export function getStorageItem<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(storageKeyForCurrentUser(key))
    if (raw === null) return null
    return JSON.parse(raw) as T
  } catch {
    console.warn(`[storage] 读取 key="${key}" 失败，数据可能已损坏，已忽略`)
    return null
  }
}

/**
 * 安全写入 localStorage 数据
 *
 * @param key - 存储键名
 * @param value - 要存储的值（会被 JSON.stringify 序列化）
 */
export function setStorageItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(storageKeyForCurrentUser(key), JSON.stringify(value))
  } catch {
    console.warn(`[storage] 写入 key="${key}" 失败，可能是存储空间已满`)
  }
}

/**
 * 安全删除 localStorage 中的指定 key
 *
 * @param key - 存储键名
 */
export function removeStorageItem(key: string): void {
  try {
    localStorage.removeItem(storageKeyForCurrentUser(key))
  } catch {
    console.warn(`[storage] 删除 key="${key}" 失败`)
  }
}

export interface UserProfile {
  name: string
  email: string
  location: string
}

export interface EducationData {
  school: string
  major: string
  degree: string
  startDate: string
  endDate: string
}

export interface ProjectData {
  name: string
  description: string
  technology: string
  role: string
}

export interface ResumeFormData {
  profile: UserProfile
  education: EducationData
  skills: string[]
  projects: ProjectData[]
  targetRole: string
}

const STORAGE_KEY = 'offerpilot_user'
const TEMPLATE_KEY = 'offerpilot_template'

export function loadResumeData(): ResumeFormData {
  try {
    const raw = localStorage.getItem(storageKeyForCurrentUser(STORAGE_KEY))
    if (raw) {
      return migrateData(JSON.parse(raw))
    }
  } catch {
    // ignore corrupt data
  }
  return getDefaultFormData()
}

export function saveResumeData(data: ResumeFormData): void {
  localStorage.setItem(storageKeyForCurrentUser(STORAGE_KEY), JSON.stringify(data))
}

export function clearResumeData(): void {
  localStorage.removeItem(storageKeyForCurrentUser(STORAGE_KEY))
  localStorage.removeItem(storageKeyForCurrentUser(VERSIONS_KEY))
  localStorage.removeItem(storageKeyForCurrentUser(STORAGE_KEYS.FORM_DRAFT))
}

export function getDefaultFormData(): ResumeFormData {
  return {
    profile: { name: '', email: '', location: '' },
    education: { school: '', major: '', degree: '', startDate: '', endDate: '' },
    skills: [],
    projects: [],
    targetRole: '',
  }
}

function normalizeProjects(raw: unknown): ProjectData[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(
      (project): project is Record<string, unknown> => !!project && typeof project === 'object',
    )
    .map((project) => ({
      name: typeof project.name === 'string' ? project.name : '',
      description: typeof project.description === 'string' ? project.description : '',
      technology: typeof project.technology === 'string' ? project.technology : '',
      role: typeof project.role === 'string' ? project.role : '',
    }))
}

/**
 * Migrate old localStorage data to current schema.
 * Handles data from any previous version.
 */
export function migrateData(raw: unknown): ResumeFormData {
  const defaults = getDefaultFormData()
  if (!raw || typeof raw !== 'object') return defaults

  const obj = raw as Record<string, unknown>

  // Very old format: flat structure with name at top level
  if (typeof obj.name === 'string' && !obj.profile) {
    return {
      ...defaults,
      profile: {
        name: obj.name || '',
        email: (obj.email as string) || '',
        location: (obj.location as string) || '',
      },
      education: {
        school: (obj.school as string) || '',
        major: (obj.major as string) || '',
        degree: (obj.degree as string) || '',
        startDate: (obj.startDate as string) || '',
        endDate: (obj.endDate as string) || '',
      },
      skills: Array.isArray(obj.skills) ? obj.skills : [],
      projects: normalizeProjects(obj.projects),
      targetRole: (obj.targetRole as string) || '',
    }
  }

  const profile =
    obj.profile && typeof obj.profile === 'object' ? (obj.profile as Record<string, unknown>) : {}
  const education =
    obj.education && typeof obj.education === 'object'
      ? (obj.education as Record<string, unknown>)
      : {}

  return {
    profile: {
      name: (profile.name as string) || '',
      email: (profile.email as string) || '',
      location: (profile.location as string) || '',
    },
    education: {
      school: (education.school as string) || (profile.school as string) || '',
      major: (education.major as string) || (profile.major as string) || '',
      degree: (education.degree as string) || '',
      startDate: (education.startDate as string) || '',
      endDate: (education.endDate as string) || '',
    },
    skills: Array.isArray(obj.skills) ? (obj.skills as string[]) : [],
    projects: normalizeProjects(obj.projects),
    targetRole: (obj.targetRole as string) || '',
  }
}

// ─── Template preference ───

export type TemplateType = 'developer' | 'student'

export function loadTemplate(): TemplateType {
  const raw = localStorage.getItem(storageKeyForCurrentUser(TEMPLATE_KEY))
  if (raw === 'developer' || raw === 'student') return raw
  return 'developer'
}

export function saveTemplate(template: TemplateType): void {
  localStorage.setItem(storageKeyForCurrentUser(TEMPLATE_KEY), template)
}

// ─── AI Resume Version History ───

const VERSIONS_KEY = 'offerpilot_versions'

function storeVersions(versions: ResumeVersion[]): void {
  localStorage.setItem(storageKeyForCurrentUser(VERSIONS_KEY), JSON.stringify(versions))
}

export interface ResumeVersion {
  id: string
  label: string
  timestamp: number
  data: {
    summary: string
    skills: string[]
    projects: Array<{ title: string; description: string; technology: string[] }>
    score: number
    dimensionScores: {
      contentCompleteness: number
      jobMatch: number
      keywordCoverage: number
    }
    advice: string[]
  }
}

export function loadVersions(): ResumeVersion[] {
  try {
    const raw = localStorage.getItem(storageKeyForCurrentUser(VERSIONS_KEY))
    if (raw) return JSON.parse(raw) as ResumeVersion[]
  } catch {
    // ignore
  }
  return []
}

export function saveVersion(version: Omit<ResumeVersion, 'id' | 'timestamp'>): ResumeVersion {
  const versions = loadVersions()
  const newVersion: ResumeVersion = {
    ...version,
    id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
  }
  versions.unshift(newVersion)
  // Keep max 10 versions
  if (versions.length > 10) versions.length = 10
  storeVersions(versions)
  return newVersion
}

export function deleteVersion(id: string): void {
  const versions = loadVersions().filter((v) => v.id !== id)
  storeVersions(versions)
}

export function replaceVersions(versions: ResumeVersion[]): void {
  storeVersions(versions)
}
