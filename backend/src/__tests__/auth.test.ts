import request from 'supertest'
import { createApp } from '../app'

jest.mock('../lib/supabase', () => {
  const users: Array<{ id: string; username: string; password: string }> = []
  return {
    supabase: {
      from: () => ({
        select: () => ({
          eq: (field: 'id' | 'username', value: string) => ({
            maybeSingle: async () => ({
              data: users.find((user) => user[field] === value) ?? null,
            }),
            single: async () => ({
              data: users.find((user) => user[field] === value) ?? null,
            }),
          }),
        }),
        update: ({ password }: { password: string }) => ({
          eq: (_field: string, id: string) => ({
            eq: (_field: string, previousHash: string) => ({
              select: () => ({
                maybeSingle: async () => {
                  const user = users.find(
                    (entry) => entry.id === id && entry.password === previousHash,
                  )
                  if (user) user.password = password
                  return { data: user ?? null }
                },
              }),
            }),
          }),
        }),
        insert: (user: { username: string; password: string }) => ({
          select: () => ({
            single: async () => {
              const data = { ...user, id: String(users.length + 1) }
              users.push(data)
              return { data }
            },
          }),
        }),
      }),
    },
  }
})

const app = createApp()

describe('Auth API', () => {
  const testUser = { username: `test_${Date.now()}`, password: 'test123456' }
  let sessionCookie: string

  it('POST /api/auth/register — should register a new user', async () => {
    const res = await request(app).post('/api/auth/register').send(testUser)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.data.user.username).toBe(testUser.username)
    expect(res.headers['set-cookie'][0]).toContain('HttpOnly')
    expect(res.body.data.token).toBeUndefined()
    sessionCookie = res.headers['set-cookie'][0].split(';')[0]
    expect(sessionCookie).toContain('offerpilot_session=')
  })

  it('POST /api/auth/register — should reject duplicate username', async () => {
    const res = await request(app).post('/api/auth/register').send(testUser)

    expect(res.status).toBe(409)
    expect(res.body.success).toBe(false)
  })

  it('POST /api/auth/register — should reject short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'newuser', password: '123' })

    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
  })

  it('POST /api/auth/register — should reject short username', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'a', password: 'test123' })

    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
  })

  it('POST /api/auth/login — should login with correct credentials', async () => {
    const res = await request(app).post('/api/auth/login').send(testUser)

    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    sessionCookie = res.headers['set-cookie'][0].split(';')[0]
  })

  it('POST /api/auth/login — should reject wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: testUser.username, password: 'wrongpassword' })

    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
  })

  it('POST /api/auth/login — should reject non-existent user', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'nonexistent', password: 'test123' })

    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
  })

  it('GET /api/auth/me — should return user with valid token', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', sessionCookie)

    expect(res.status).toBe(200)
    expect(res.body.data.user.username).toBe(testUser.username)
  })

  it('GET /api/auth/me — should reject without token', async () => {
    const res = await request(app).get('/api/auth/me')

    expect(res.status).toBe(401)
    expect(res.body.success).toBe(false)
  })

  it('invalidates the existing cookie after changing the password', async () => {
    const change = await request(app)
      .post('/api/auth/password')
      .set('Cookie', sessionCookie)
      .send({ currentPassword: testUser.password, newPassword: 'updated-test-password' })
    expect(change.status).toBe(200)

    const session = await request(app).get('/api/auth/me').set('Cookie', sessionCookie)
    expect(session.status).toBe(401)
  })

  it('POST protected route — should reject without auth', async () => {
    const res = await request(app).post('/api/resume/generate').send({ name: 'test' })

    expect(res.status).toBe(401)
  })
})
