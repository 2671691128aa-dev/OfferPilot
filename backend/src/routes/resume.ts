import { Router, Request, Response } from 'express'
import { generateResumeWithTools, optimizeResume } from '../services/aiService'
import { buildResumePrompt } from '../prompts/resumePrompt'
import { buildOptimizePrompt } from '../prompts/optimizePrompt'
import { scoreResume } from '../services/scoringEngine'
import { validateBody } from '../middleware/validateBody'
import {
  resumeGenerateRequestSchema,
  optimizeResumeRequestSchema,
  generatedResumeSchema,
  optimizeResumeSchema,
} from '../schemas/ai'
import { respondAIError, sendAIStream } from '../services/aiOutput'

const router = Router()

function scoreGeneratedResume(
  resume: ReturnType<typeof generatedResumeSchema.parse>,
  name: string,
  sourceProjects: Array<{ name: string; description: string; technology: string; role: string }>,
  targetRole: string,
  hasEmail: boolean,
  hasEducation: boolean,
) {
  const projects = resume.projects.map((project) => {
    const source = sourceProjects.find((item) => item.name === project.title)
    return {
      name: project.title,
      description: project.description,
      technology: project.technology.join(', '),
      role: source?.role || '',
    }
  })
  const skills = resume.skills
  const resumeText = [
    name,
    resume.summary,
    ...projects.map(
      (project) => `${project.name} ${project.description} ${project.technology} ${project.role}`,
    ),
    ...skills,
  ].join(' ')

  return scoreResume({
    resumeText,
    projects,
    skills,
    targetRole,
    summary: resume.summary,
    hasEmail,
    hasEducation,
  })
}

// POST /api/resume/generate — non-streaming (fallback)
router.post('/generate', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, resumeGenerateRequestSchema)
    if (!input) return
    const { name, email = '', location = '', education, skills, projects, targetRole } = input

    const { system, user } = buildResumePrompt({
      name,
      email,
      location: location || '',
      education: {
        school: education?.school || '',
        major: education?.major || '',
        degree: education?.degree || '',
        startDate: education?.startDate || '',
        endDate: education?.endDate || '',
      },
      skills: skills || [],
      projects: projects || [],
      targetRole: targetRole || '',
    })

    const scoringInput = {
      resumeText: name,
      projects: projects || [],
      skills: skills || [],
      targetRole: targetRole || '',
      hasEmail: !!(email && email.trim()),
      hasEducation: !!(education && education.school),
    }

    const result = await generateResumeWithTools(system, user, scoringInput)
    const data = generatedResumeSchema.parse(JSON.parse(result))

    // Apply rule-based scoring
    const scoreResult = scoreGeneratedResume(
      data,
      name,
      projects,
      targetRole,
      !!email,
      !!education?.school,
    )

    return res.json({
      success: true,
      data: {
        ...data,
        score: scoreResult.overallScore,
        dimensionScores: scoreResult.dimensionScores,
        scoreBreakdown: scoreResult.breakdown,
      },
    })
  } catch (err: unknown) {
    return respondAIError(res, 'resume/generate', err)
  }
})

// POST /api/resume/generate/stream — SSE streaming
router.post('/generate/stream', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, resumeGenerateRequestSchema)
    if (!input) return
    const { name, email = '', location = '', education, skills, projects, targetRole } = input

    const { system, user } = buildResumePrompt({
      name,
      email,
      location: location || '',
      education: {
        school: education?.school || '',
        major: education?.major || '',
        degree: education?.degree || '',
        startDate: education?.startDate || '',
        endDate: education?.endDate || '',
      },
      skills: skills || [],
      projects: projects || [],
      targetRole: targetRole || '',
    })

    await sendAIStream(res, system, user, generatedResumeSchema, (data) => {
      const scoreResult = scoreGeneratedResume(
        data,
        name,
        projects,
        targetRole,
        !!email,
        !!education?.school,
      )
      return {
        ...data,
        score: scoreResult.overallScore,
        dimensionScores: scoreResult.dimensionScores,
        scoreBreakdown: scoreResult.breakdown,
      }
    })
  } catch (err: unknown) {
    return respondAIError(res, 'resume/generate/stream', err)
  }
})

// POST /api/resume/optimize — non-streaming (fallback)
router.post('/optimize', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, optimizeResumeRequestSchema)
    if (!input) return
    const { resumeText, targetRole } = input

    const { system, user } = buildOptimizePrompt(resumeText, targetRole)
    const result = await optimizeResume(system, user)
    const data = optimizeResumeSchema.parse(JSON.parse(result))

    return res.json({ success: true, data })
  } catch (err: unknown) {
    return respondAIError(res, 'resume/optimize', err)
  }
})

// POST /api/resume/optimize/stream — SSE streaming
router.post('/optimize/stream', async (req: Request, res: Response) => {
  try {
    const input = validateBody(req, res, optimizeResumeRequestSchema)
    if (!input) return
    const { resumeText, targetRole } = input

    const { system, user } = buildOptimizePrompt(resumeText, targetRole)

    await sendAIStream(res, system, user, optimizeResumeSchema)
  } catch (err: unknown) {
    return respondAIError(res, 'resume/optimize/stream', err)
  }
})

export default router
