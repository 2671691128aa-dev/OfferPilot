import request from 'supertest'
import jwt from 'jsonwebtoken'
import { createApp } from '../app'
import { analyzeJD, streamAI } from '../services/aiService'

jest.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: 'test-user' } }) }) }),
    }),
  },
}))
jest.mock('../services/aiService')

describe('Job keyword coverage', () => {
  const app = createApp()
  const token = jwt.sign({ userId: 'test-user', username: 'test' }, process.env.JWT_SECRET!)
  const input = {
    jd: '熟悉 React、TypeScript、Java、C++、Spring Boot、Next.js 和 Docker。',
    userSkills: ['ＲｅａｃｔＪＳ', 'C#', 'JavaScript', 'Spring'],
    candidate: {
      projects: [{ name: '校园项目', description: '用TS开发页面', technology: 'NextJS' }],
    },
  }
  const modelOutput = JSON.stringify({
    matchScore: 70,
    requiredSkills: [
      'React',
      'ReactJS',
      'TypeScript',
      'Java',
      'C++',
      'Spring Boot',
      'Next.js',
      'Docker',
      'Django',
      '',
    ],
    advantages: [],
    gaps: [],
  })
  const expected = {
    matched: 3,
    items: [
      { keyword: 'React', evidence: { source: 'skill', label: 'ＲｅａｃｔＪＳ' } },
      { keyword: 'TypeScript', evidence: { source: 'project', label: '校园项目' } },
      { keyword: 'Java', evidence: null },
      { keyword: 'C++', evidence: null },
      { keyword: 'Spring Boot', evidence: null },
      { keyword: 'Next.js', evidence: { source: 'project', label: '校园项目' } },
      { keyword: 'Docker', evidence: null },
    ],
  }

  it('links verifiable terms to candidate evidence and filters model-only terms', async () => {
    jest.mocked(analyzeJD).mockResolvedValueOnce(modelOutput)
    const response = await request(app)
      .post('/api/job/analyze')
      .set('Authorization', 'Bearer ' + token)
      .send(input)

    expect(response.status).toBe(200)
    expect(response.body.data).toMatchObject({ matchScore: 70, keywordCoverage: expected })
  })

  it('includes the same coverage in the validated streaming result', async () => {
    jest.mocked(streamAI).mockImplementationOnce(async function* () {
      yield modelOutput
    })
    const response = await request(app)
      .post('/api/job/analyze/stream')
      .set('Authorization', 'Bearer ' + token)
      .send(input)

    const events = response.text
      .trim()
      .split('\n\n')
      .map((event: string) => JSON.parse(event.slice(6)))
    expect(events.at(-1)).toMatchObject({ type: 'done', data: { keywordCoverage: expected } })
  })
})
