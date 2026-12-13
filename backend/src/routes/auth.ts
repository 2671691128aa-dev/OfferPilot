import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { supabase } from '../lib/supabase'
import authMiddleware, { AuthRequest, passwordVersion } from '../middleware/authMiddleware'
import { validateBody } from '../middleware/validateBody'
import {
  changePasswordRequestSchema,
  deleteAccountRequestSchema,
  loginRequestSchema,
  registerRequestSchema,
} from '../schemas/auth'

const JWT_SECRET = process.env.JWT_SECRET
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required')
}

const router = Router()
const SESSION_COOKIE = 'offerpilot_session'
const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000

function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  })
}

// 注册
router.post('/register', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, registerRequestSchema)
    if (!input) return
    const { username, password } = input

    // Check duplicate
    const { data: existing, error: lookupError } = await supabase
      .from('users')
      .select('id')
      .eq('username', username)
      .maybeSingle()

    if (lookupError) {
      console.error('[auth/register] Supabase lookup error:', lookupError)
      return res.status(500).json({ success: false, message: '账号服务暂时不可用，请稍后重试' })
    }

    if (existing) {
      return res.status(409).json({ success: false, message: '用户名已存在' })
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const { data: newUser, error } = await supabase
      .from('users')
      .insert({ username, password: hashedPassword })
      .select('id, username')
      .single()

    if (error) {
      console.error('[auth/register] Supabase error:', error)
      if (error.code === '23505') {
        return res.status(409).json({ success: false, message: '用户名已存在' })
      }
      return res.status(500).json({ success: false, message: '注册失败，请稍后重试' })
    }

    const token = jwt.sign(
      {
        userId: newUser.id,
        username: newUser.username,
        credential: passwordVersion(hashedPassword),
      },
      JWT_SECRET,
      {
        expiresIn: '7d',
      },
    )
    setSessionCookie(res, token)

    res.json({
      success: true,
      data: { user: { id: newUser.id, username: newUser.username } },
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '注册失败'
    console.error('[auth/register]', message)
    res.status(500).json({ success: false, message })
  }
})

// 登录
router.post('/login', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, loginRequestSchema)
    if (!input) return
    const { username, password } = input

    const { data: user, error } = await supabase
      .from('users')
      .select('id, username, password')
      .eq('username', username)
      .maybeSingle()

    if (error) {
      console.error('[auth/login] database unavailable', error.code)
      return res.status(503).json({ success: false, message: '账号服务暂时不可用，请稍后重试' })
    }
    if (!user) {
      return res.status(401).json({ success: false, message: '用户名或密码错误' })
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      return res.status(401).json({ success: false, message: '用户名或密码错误' })
    }

    const token = jwt.sign(
      { userId: user.id, username: user.username, credential: passwordVersion(user.password) },
      JWT_SECRET,
      {
        expiresIn: '7d',
      },
    )
    setSessionCookie(res, token)

    res.json({
      success: true,
      data: { user: { id: user.id, username: user.username } },
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '登录失败'
    console.error('[auth/login]', message)
    res.status(500).json({ success: false, message })
  }
})

router.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  })
  res.json({ success: true })
})

router.post('/password', authMiddleware, async (req: AuthRequest, res: Response) => {
  const input = validateBody(req, res, changePasswordRequestSchema)
  if (!input) return

  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('id, password')
      .eq('id', req.user!.userId)
      .single()

    if (error || !user || !(await bcrypt.compare(input.currentPassword, user.password))) {
      return res.status(400).json({ success: false, message: '当前密码不正确' })
    }

    const hashedPassword = await bcrypt.hash(input.newPassword, 10)
    const { data: updated, error: updateError } = await supabase
      .from('users')
      .update({ password: hashedPassword })
      .eq('id', user.id)
      .eq('password', user.password)
      .select('id')
      .maybeSingle()

    if (updateError) {
      console.error('[auth/password]', updateError)
      return res.status(500).json({ success: false, message: '密码修改失败，请稍后重试' })
    }
    if (!updated) {
      return res.status(409).json({ success: false, message: '密码已变更，请重新登录后再试' })
    }

    return res.json({ success: true, data: { message: '密码已修改' } })
  } catch (error) {
    console.error('[auth/password]', error)
    return res.status(500).json({ success: false, message: '密码修改失败，请稍后重试' })
  }
})

router.delete('/account', authMiddleware, async (req: AuthRequest, res: Response) => {
  const input = validateBody(req, res, deleteAccountRequestSchema)
  if (!input) return

  try {
    const { data: user, error: lookupError } = await supabase
      .from('users')
      .select('id, password')
      .eq('id', req.user!.userId)
      .single()

    if (lookupError || !user || !(await bcrypt.compare(input.password, user.password))) {
      return res.status(400).json({ success: false, message: '密码不正确' })
    }

    for (const table of ['resume_versions', 'user_preferences', 'resumes'] as const) {
      const { error } = await supabase.from(table).delete().eq('user_id', user.id)
      if (error) {
        console.error(`[auth/delete-account:${table}]`, error)
        return res.status(500).json({ success: false, message: '账号数据清理失败，请联系支持' })
      }
    }

    const { error: deleteError } = await supabase.from('users').delete().eq('id', user.id)
    if (deleteError) {
      console.error('[auth/delete-account:user]', deleteError)
      return res.status(500).json({ success: false, message: '账号删除失败，请稍后重试' })
    }

    res.clearCookie(SESSION_COOKIE, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    })
    return res.json({ success: true, data: { message: '账号和关联数据已删除' } })
  } catch (error) {
    console.error('[auth/delete-account]', error)
    return res.status(500).json({ success: false, message: '账号删除失败，请稍后重试' })
  }
})

// 获取当前用户
router.get('/me', authMiddleware, (req: AuthRequest, res: Response) => {
  const { userId, username } = req.user!
  res.json({ success: true, data: { user: { userId, id: userId, username } } })
})

export default router
