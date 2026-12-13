import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { createHmac } from 'node:crypto'
import { supabase } from '../lib/supabase'

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET environment variable is required')
  return secret
}

const JWT_SECRET = getJwtSecret()

export function passwordVersion(hash: string): string {
  return createHmac('sha256', JWT_SECRET).update(hash).digest('base64url')
}

export interface AuthRequest extends Request {
  user?: { userId: string; username: string }
}

export default async function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization
  const bearerToken = header?.startsWith('Bearer ') ? header.slice(7) : null
  const cookieToken = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('offerpilot_session='))
    ?.slice('offerpilot_session='.length)
  const token = bearerToken || cookieToken

  if (!token) {
    res.status(401).json({ success: false, message: '未登录，请先登录' })
    return
  }

  try {
    const payload = jwt.verify(decodeURIComponent(token), JWT_SECRET) as unknown as {
      userId: string
      username: string
      credential?: string
    }

    if (typeof payload.userId !== 'string' || typeof payload.username !== 'string') {
      throw new Error('Invalid session')
    }
    let userExists = false
    try {
      const { data: user, error } = await supabase
        .from('users')
        .select('id, password')
        .eq('id', payload.userId)
        .maybeSingle()

      if (error) {
        res.status(503).json({ success: false, message: '账号服务暂时不可用，请稍后重试' })
        return
      }
      userExists =
        !!user &&
        (bearerToken && !payload.credential
          ? true
          : payload.credential === passwordVersion(user.password))
    } catch {
      res.status(503).json({ success: false, message: '账号服务暂时不可用，请稍后重试' })
      return
    }

    if (!userExists) {
      res.clearCookie('offerpilot_session', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      })
      res.status(401).json({ success: false, message: '账号已失效，请重新登录' })
      return
    }

    req.user = payload
    next()
  } catch {
    res.clearCookie('offerpilot_session', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    })
    res.status(401).json({ success: false, message: '登录已过期，请重新登录' })
  }
}
