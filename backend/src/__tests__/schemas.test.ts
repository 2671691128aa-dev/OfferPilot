import {
  analyzeJobRequestSchema,
  generatedResumeSchema,
  optimizeResumeSchema,
  resumeGenerateRequestSchema,
} from '../schemas/ai'

describe('AI request and response schemas', () => {
  it('normalizes older project payloads by adding an empty role', () => {
    const result = resumeGenerateRequestSchema.safeParse({
      name: '张三',
      skills: ['React'],
      projects: [{ name: '作品集', description: '个人网站', technology: 'React' }],
    })

    expect(result.success).toBe(true)
    if (result.success) expect(result.data.projects[0].role).toBe('')
  })

  it('rejects invalid generated resume output shapes', () => {
    const result = generatedResumeSchema.safeParse({
      summary: '计算机专业学生',
      skills: ['React'],
      projects: [{ title: '作品集', description: '项目描述', technology: 'React' }],
      advice: [],
    })

    expect(result.success).toBe(false)
  })

  it('rejects AI scores outside the documented range', () => {
    const result = optimizeResumeSchema.safeParse({
      score: 120,
      advantages: [],
      problems: [],
      suggestions: [],
    })

    expect(result.success).toBe(false)
  })

  it('limits pasted job descriptions before prompt construction', () => {
    const result = analyzeJobRequestSchema.safeParse({ jd: '岗位'.repeat(12000) })
    expect(result.success).toBe(false)
  })
})
