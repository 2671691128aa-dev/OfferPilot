import { z } from 'zod'

const scoreSchema = z.number().int().min(0).max(100)
const scoreDimensionSchema = z.object({
  score: scoreSchema,
  weight: z.number().min(0).max(100),
  reasons: z.array(z.string()),
})

export const generatedResumeSchema = z.object({
  summary: z.string(),
  skills: z.array(z.string()),
  projects: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      technology: z.array(z.string()),
    }),
  ),
  advice: z.array(z.string()),
})

export const optimizeResumeSchema = z.object({
  score: scoreSchema,
  advantages: z.array(z.string()),
  problems: z.array(z.string()),
  suggestions: z.array(z.string()),
})

export const analyzeJobSchema = z.object({
  matchScore: scoreSchema,
  requiredSkills: z.array(z.string()),
  advantages: z.array(z.string()),
  gaps: z.array(z.string()),
})

export const optimizeProjectSchema = z.object({
  optimizedDescription: z.string(),
})

export const interviewQuestionsSchema = z.object({
  questions: z
    .array(
      z.object({
        id: z.number().int().positive(),
        category: z.string(),
        question: z.string(),
        context: z.string(),
        expectedTopics: z.array(z.string()),
      }),
    )
    .min(1),
})

export const interviewEvaluationSchema = z.object({
  score: scoreSchema,
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  suggestedImprovement: z.string(),
  strongExample: z.string(),
})

export const interviewReportSchema = z.object({
  overallScore: scoreSchema,
  questionScores: z.array(z.object({ questionId: z.number().int(), score: scoreSchema })),
  topStrengths: z.array(z.string()),
  keyImprovements: z.array(z.string()),
  practiceTopics: z.array(z.string()),
  summary: z.string(),
})

export const careerRoadmapSchema = z.object({
  currentLevel: z.string(),
  levelAnalysis: z.string(),
  skillGaps: z.array(z.object({ skill: z.string(), priority: z.string(), reason: z.string() })),
  projectSuggestions: z.array(
    z.object({ title: z.string(), description: z.string(), skillsLearned: z.array(z.string()) }),
  ),
  shortTermPlan: z.array(z.string()),
  midTermPlan: z.array(z.string()),
  recommendedResources: z.array(z.string()),
})

export const resumeGenerateRequestSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.union([z.string().email(), z.literal('')]).optional(),
  location: z.string().max(120).optional(),
  education: z
    .object({
      school: z.string().max(160).optional(),
      major: z.string().max(160).optional(),
      degree: z.string().max(80).optional(),
      startDate: z.string().max(30).optional(),
      endDate: z.string().max(30).optional(),
    })
    .optional(),
  skills: z.array(z.string().trim().min(1).max(80)).max(100).default([]),
  projects: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(160),
        description: z.string().max(4000).default(''),
        technology: z.string().max(500).default(''),
        role: z.string().max(4000).default(''),
      }),
    )
    .max(30)
    .default([]),
  targetRole: z.string().max(120).default(''),
})

export const optimizeResumeRequestSchema = z.object({
  resumeText: z.string().trim().min(1).max(30000),
  targetRole: z.string().max(120).optional(),
})

export const analyzeJobRequestSchema = z.object({
  jd: z.string().trim().min(1).max(20000),
  userSkills: z.array(z.string().max(80)).max(100).default([]),
  candidate: z
    .object({
      summary: z.string().max(4000).optional(),
      education: z
        .object({
          school: z.string().max(160),
          major: z.string().max(160),
          degree: z.string().max(80),
        })
        .optional(),
      projects: z
        .array(
          z.object({
            name: z.string().max(160),
            description: z.string().max(4000),
            technology: z.string().max(500).optional(),
            role: z.string().max(4000).optional(),
          }),
        )
        .max(30)
        .optional(),
    })
    .optional(),
})

export const optimizeProjectRequestSchema = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().max(4000).default(''),
  technology: z.string().max(500).default(''),
  role: z.string().max(4000).default(''),
})

export const interviewEvaluationRequestSchema = z.object({
  question: z.string().max(4000).default(''),
  expectedTopics: z.array(z.string().max(300)).max(30).default([]),
  userAnswer: z.string().trim().min(1).max(12000),
  targetRole: z.string().max(120).default(''),
})

export const interviewQuestionsRequestSchema = z.object({
  targetRole: z.string().trim().min(1).max(120),
  resumeData: z.object({
    skills: z.array(z.string().max(80)).max(100).default([]),
    projects: z
      .array(
        z.object({
          name: z.string().max(160),
          description: z.string().max(4000),
          technology: z.string().max(500).optional(),
          role: z.string().max(4000).optional(),
        }),
      )
      .max(30)
      .default([]),
    summary: z.string().max(4000).optional(),
  }),
})

export const interviewReportRequestSchema = z.object({
  targetRole: z.string().max(120).default(''),
  questions: z
    .array(z.object({ id: z.number().int(), category: z.string(), question: z.string() }))
    .min(1)
    .max(30),
  answers: z
    .array(
      z.object({ questionId: z.number().int(), answer: z.string().max(12000), score: scoreSchema }),
    )
    .max(30),
})

export const careerRoadmapRequestSchema = z.object({
  skills: z.array(z.string().max(80)).max(100).default([]),
  projects: z
    .array(
      z.object({
        name: z.string().max(160),
        description: z.string().max(4000),
        technology: z.string().max(500).default(''),
        role: z.string().max(4000).default(''),
      }),
    )
    .max(30)
    .default([]),
  targetRole: z.string().max(120).default(''),
  scoreBreakdown: z
    .object({
      starCompleteness: scoreDimensionSchema,
      quantitativeMetrics: scoreDimensionSchema,
      keywordDensity: scoreDimensionSchema,
      actionVerbs: scoreDimensionSchema,
      contentCompleteness: scoreDimensionSchema,
      jobMatch: scoreDimensionSchema,
      lengthBalance: scoreDimensionSchema,
    })
    .optional(),
})
