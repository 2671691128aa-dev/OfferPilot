import { Router, Request, Response } from 'express'
import { analyzeJD } from '../services/aiService'
import { buildJDPrompt } from '../prompts/jdPrompt'
import { validateBody } from '../middleware/validateBody'
import { analyzeJobRequestSchema, analyzeJobSchema } from '../schemas/ai'
import { respondAIError, sendAIStream } from '../services/aiOutput'

const router = Router()

// POST /api/job/analyze — non-streaming
router.post('/analyze', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, analyzeJobRequestSchema)
    if (!input) return
    const { jd, userSkills, candidate } = input

    const { system, user } = buildJDPrompt(jd, userSkills || [], candidate)
    const result = await analyzeJD(system, user)
    const data = analyzeJobSchema.parse(JSON.parse(result))

    return res.json({ success: true, data })
  } catch (err: unknown) {
    return respondAIError(res, 'job/analyze', err)
  }
})

// POST /api/job/analyze/stream — SSE streaming
router.post('/analyze/stream', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, analyzeJobRequestSchema)
    if (!input) return
    const { jd, userSkills, candidate } = input

    const { system, user } = buildJDPrompt(jd, userSkills || [], candidate)

    await sendAIStream(res, system, user, analyzeJobSchema)
  } catch (err: unknown) {
    return respondAIError(res, 'job/analyze/stream', err)
  }
})

export default router
