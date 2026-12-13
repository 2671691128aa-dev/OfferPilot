import { z } from 'zod'

const profileSchema = z.object({
  name: z.string().max(80).default(''),
  email: z.union([z.string().email(), z.literal('')]).default(''),
  location: z.string().max(120).default(''),
})

const educationSchema = z.object({
  school: z.string().max(160).default(''),
  major: z.string().max(160).default(''),
  degree: z.string().max(80).default(''),
  startDate: z.string().max(30).default(''),
  endDate: z.string().max(30).default(''),
})

const projectSchema = z.object({
  name: z.string().max(160).default(''),
  description: z.string().max(4000).default(''),
  technology: z.string().max(500).default(''),
  role: z.string().max(4000).default(''),
})

export const saveResumeDataSchema = z.object({
  profile: profileSchema.default({ name: '', email: '', location: '' }),
  education: educationSchema.default({
    school: '',
    major: '',
    degree: '',
    startDate: '',
    endDate: '',
  }),
  skills: z.array(z.string().max(80)).max(100).default([]),
  projects: z.array(projectSchema).max(30).default([]),
  targetRole: z.string().max(120).default(''),
})

export const saveResumeVersionSchema = z.object({
  label: z.string().trim().min(1).max(80).default('AI 生成版本'),
  data: z.object({
    summary: z.string().max(4000),
    skills: z.array(z.string().max(80)).max(100),
    projects: z
      .array(
        z.object({
          title: z.string().max(160),
          description: z.string().max(4000),
          technology: z.array(z.string().max(80)).max(50),
        }),
      )
      .max(30),
    score: z.number().int().min(0).max(100),
    dimensionScores: z.object({
      contentCompleteness: z.number().min(0).max(100),
      jobMatch: z.number().min(0).max(100),
      keywordCoverage: z.number().min(0).max(100),
    }),
    scoreBreakdown: z.record(z.string(), z.unknown()).optional(),
    advice: z.array(z.string().max(1000)).max(100),
  }),
})

export const savePreferenceSchema = z.object({
  template: z.enum(['developer', 'student']).default('developer'),
})

export const scoreResumeRequestSchema = z.object({
  projects: z.array(projectSchema).max(30).default([]),
  skills: z.array(z.string().max(80)).max(100).default([]),
  targetRole: z.string().max(120).default(''),
  summary: z.string().max(4000).default(''),
  hasEmail: z.boolean().default(false),
  hasEducation: z.boolean().default(false),
})
