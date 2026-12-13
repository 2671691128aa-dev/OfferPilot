import { Router, Request, Response } from 'express'
import { generateInterviewQuestions } from '../services/aiService'
import {
  buildInterviewQuestionsPrompt,
  buildAnswerEvalPrompt,
  buildInterviewReportPrompt,
} from '../prompts/interviewPrompt'
import { validateBody } from '../middleware/validateBody'
import {
  interviewQuestionsRequestSchema,
  interviewQuestionsSchema,
  interviewEvaluationRequestSchema,
  interviewEvaluationSchema,
  interviewReportRequestSchema,
  interviewReportSchema,
} from '../schemas/ai'
import { respondAIError, sendAIStream } from '../services/aiOutput'

const router = Router()

// POST /api/interview/questions — non-streaming (structured JSON)
router.post('/questions', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, interviewQuestionsRequestSchema)
    if (!input) return
    const { targetRole, resumeData } = input

    if (!resumeData.skills.length && !resumeData.projects.length) {
      return res.status(400).json({ success: false, message: '请先填写技能或项目经历' })
    }

    const { system, user } = buildInterviewQuestionsPrompt(targetRole, resumeData)
    const result = await generateInterviewQuestions(system, user)
    const data = interviewQuestionsSchema.parse(JSON.parse(result))

    return res.json({ success: true, data })
  } catch (err: unknown) {
    return respondAIError(res, 'interview/questions', err)
  }
})

// POST /api/interview/evaluate/stream — SSE streaming
router.post('/evaluate/stream', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, interviewEvaluationRequestSchema)
    if (!input) return
    const { question, expectedTopics, userAnswer, targetRole } = input

    const { system, user } = buildAnswerEvalPrompt(
      question || '',
      expectedTopics || [],
      userAnswer,
      targetRole || '',
    )

    await sendAIStream(res, system, user, interviewEvaluationSchema)
  } catch (err: unknown) {
    return respondAIError(res, 'interview/evaluate/stream', err)
  }
})

// POST /api/interview/report/stream — SSE streaming
router.post('/report/stream', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, interviewReportRequestSchema)
    if (!input) return
    const { targetRole, questions, answers } = input

    const { system, user } = buildInterviewReportPrompt(targetRole || '', questions, answers)

    await sendAIStream(res, system, user, interviewReportSchema)
  } catch (err: unknown) {
    return respondAIError(res, 'interview/report/stream', err)
  }
})

export default router
