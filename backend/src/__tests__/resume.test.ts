import request from 'supertest'
import { EventEmitter } from 'node:events'
import type { Response } from 'express'
import jwt from 'jsonwebtoken'
import { createApp } from '../app'
import { streamAI } from '../services/aiService'
import { sendAIStream } from '../services/aiOutput'
import { generatedResumeSchema } from '../schemas/ai'

jest.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: 'test-user' } }) }) }),
    }),
  },
}))
jest.mock('../services/aiService')

const app = createApp()

describe('Resume API', () => {
  const token = jwt.sign({ userId: 'test-user', username: 'test' }, process.env.JWT_SECRET!)

  it('POST /api/resume/generate — should reject missing name', async () => {
    const res = await request(app)
      .post('/api/resume/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ skills: ['React'], projects: [] })

    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
  })

  it('POST /api/resume/generate — should reject without auth', async () => {
    const res = await request(app).post('/api/resume/generate').send({ name: '测试用户' })

    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
  })

  it('POST /api/resume/optimize — should reject empty resume text', async () => {
    const res = await request(app)
      .post('/api/resume/optimize')
      .set('Authorization', `Bearer ${token}`)
      .send({ resumeText: '' })

    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
  })

  it('scores the generated projects and skills in the validated SSE result', async () => {
    jest.mocked(streamAI).mockImplementationOnce(async function* () {
      yield JSON.stringify({
        summary: '前端开发实习候选人',
        skills: ['JavaScript', 'HTML', 'CSS'],
        projects: [{ title: '作品集', description: '实现响应式布局', technology: ['React'] }],
        advice: [],
      })
    })
    const res = await request(app)
      .post('/api/resume/generate/stream')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: '测试用户', targetRole: '前端开发实习', skills: ['Python'] })
    const events = res.text
      .trim()
      .split('\n\n')
      .map((line: string) => JSON.parse(line.slice(6)))
    expect(events.at(-1)).toMatchObject({
      type: 'done',
      data: { dimensionScores: { jobMatch: expect.any(Number) } },
    })
    expect(events.at(-1).data.dimensionScores.jobMatch).toBeGreaterThanOrEqual(70)
  })

  it('sends an error instead of accepting malformed model output', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {})
    jest.mocked(streamAI).mockImplementationOnce(async function* () {
      yield '{"summary":"partial"}'
    })
    try {
      const res = await request(app)
        .post('/api/resume/generate/stream')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: '测试用户' })
      expect(res.text).toContain('"type":"error"')
      expect(res.text).not.toContain('"type":"done"')
    } finally {
      log.mockRestore()
    }
  })

  it('cancels the upstream model request after the client disconnects', async () => {
    const response = Object.assign(new EventEmitter(), {
      writableEnded: false,
      setHeader: jest.fn(),
      flushHeaders: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    })
    let upstream: AbortSignal | undefined
    jest.mocked(streamAI).mockImplementationOnce(async function* (_system, _user, signal) {
      upstream = signal
      yield '{}'
      if (signal && !signal.aborted) {
        await new Promise<void>((resolve) =>
          signal.addEventListener('abort', () => resolve(), { once: true }),
        )
      }
    })
    const completion = sendAIStream(response as unknown as Response, '', '', generatedResumeSchema)
    response.emit('close')
    await completion
    expect(upstream?.aborted).toBe(true)
    expect(response.write).not.toHaveBeenCalledWith(expect.stringContaining('"type":"done"'))
  })
})
