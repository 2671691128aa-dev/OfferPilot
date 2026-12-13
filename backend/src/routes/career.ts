import { Router, Request, Response } from 'express'
import { buildCareerRoadmapPrompt } from '../prompts/careerRoadmapPrompt'
import { validateBody } from '../middleware/validateBody'
import { careerRoadmapRequestSchema, careerRoadmapSchema } from '../schemas/ai'
import { respondAIError, sendAIStream } from '../services/aiOutput'

const router = Router()

// POST /api/career/roadmap/stream — SSE streaming
router.post('/roadmap/stream', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, careerRoadmapRequestSchema)
    if (!input) return
    const { skills, projects, targetRole, scoreBreakdown } = input

    const { system, user } = buildCareerRoadmapPrompt({
      skills: skills || [],
      projects: projects || [],
      targetRole: targetRole || '',
      scoreBreakdown: scoreBreakdown || undefined,
    })

    await sendAIStream(res, system, user, careerRoadmapSchema)
  } catch (err: unknown) {
    return respondAIError(res, 'career/roadmap/stream', err)
  }
})

export default router
