import express from 'express'
import cors from 'cors'
import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import type { AuthRequest } from './middleware/authMiddleware'
import authRoutes from './routes/auth'
import resumeRoutes from './routes/resume'
import resumeDataRoutes from './routes/resumeData'
import jobRoutes from './routes/job'
import projectRoutes from './routes/project'
import scoringRoutes from './routes/scoring'
import careerRoutes from './routes/career'
import interviewRoutes from './routes/interview'
import authMiddleware from './middleware/authMiddleware'
import { supabase } from './lib/supabase'

const ALLOWED_ORIGINS = [
  'https://offer-pilot-1.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
  ...(process.env.FRONTEND_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
]

export function createApp() {
  const app = express()

  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1)
  app.use(cors({ origin: ALLOWED_ORIGINS, credentials: true }))
  app.use(express.json({ limit: '100kb' }))

  // General API rate limit
  const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: '请求过于频繁，请稍后再试' },
  })
  app.use(generalLimiter)

  // Stricter rate limit for auth routes
  const authLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: '登录尝试过于频繁，请1分钟后再试' },
  })
  app.use(
    ['/api/auth/login', '/api/auth/register', '/api/auth/password', '/api/auth/account'],
    authLimiter,
  )

  app.get('/', (_req, res) => {
    res.json({ message: 'OfferPilot API running' })
  })

  app.get('/health/ready', async (_req, res) => {
    const { error } = await supabase
      .from('users')
      .select('id')
      .limit(1)
      .abortSignal(AbortSignal.timeout(3000))
    if (error) {
      return res.status(503).json({ status: 'degraded', dependencies: { database: 'unavailable' } })
    }
    return res.json({ status: 'ready', dependencies: { database: 'available' } })
  })

  app.use('/api/auth', authRoutes)
  app.use(authMiddleware)

  const aiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    keyGenerator: (req) =>
      (req as AuthRequest).user?.userId || ipKeyGenerator(req.ip || '127.0.0.1'),
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'AI 使用次数较多，请稍后再试' },
  })
  const activeAIRequests = new Map<string, number>()
  app.use(
    [
      '/api/resume/generate',
      '/api/resume/optimize',
      '/api/job/analyze',
      '/api/project/optimize',
      '/api/career/roadmap',
      '/api/interview',
    ],
    aiLimiter,
    (req, res, next) => {
      const account = (req as AuthRequest).user!.userId
      const active = activeAIRequests.get(account) ?? 0
      if (active >= 2) {
        res.status(429).json({ success: false, message: '已有 AI 任务正在运行，请稍后重试' })
        return
      }

      activeAIRequests.set(account, active + 1)
      res.once('close', () => {
        const remaining = (activeAIRequests.get(account) ?? 1) - 1
        if (remaining > 0) activeAIRequests.set(account, remaining)
        else activeAIRequests.delete(account)
      })
      next()
    },
  )
  app.use('/api/resume', resumeRoutes)
  app.use('/api/resume', resumeDataRoutes)
  app.use('/api/job', jobRoutes)
  app.use('/api/project', projectRoutes)
  app.use('/api/score', scoringRoutes)
  app.use('/api/career', careerRoutes)
  app.use('/api/interview', interviewRoutes)

  return app
}
