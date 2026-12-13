import { Router, Request, Response } from 'express'
import { optimizeProject } from '../services/aiService'
import { buildProjectOptimizePrompt } from '../prompts/projectPrompt'
import { validateBody } from '../middleware/validateBody'
import { optimizeProjectRequestSchema, optimizeProjectSchema } from '../schemas/ai'
import { respondAIError, sendAIStream } from '../services/aiOutput'

const router = Router()

// POST /api/project/optimize — non-streaming
router.post('/optimize', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, optimizeProjectRequestSchema)
    if (!input) return
    const { name, description, technology, role } = input

    const { system, user } = buildProjectOptimizePrompt({
      name,
      description: description || '',
      technology: technology || '',
      role: role || '',
    })
    const result = await optimizeProject(system, user)
    const data = optimizeProjectSchema.parse(JSON.parse(result))

    return res.json({ success: true, data })
  } catch (err: unknown) {
    return respondAIError(res, 'project/optimize', err)
  }
})

// POST /api/project/optimize/stream — SSE streaming
router.post('/optimize/stream', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, optimizeProjectRequestSchema)
    if (!input) return
    const { name, description, technology, role } = input

    const { system, user } = buildProjectOptimizePrompt({
      name,
      description: description || '',
      technology: technology || '',
      role: role || '',
    })

    await sendAIStream(res, system, user, optimizeProjectSchema)
  } catch (err: unknown) {
    return respondAIError(res, 'project/optimize/stream', err)
  }
})

export default router
