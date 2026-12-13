import { Request, Response } from 'express'
import { ZodType } from 'zod'

export function validateBody<T>(req: Request, res: Response, schema: ZodType<T>): T | null {
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: '请求参数无效，请检查输入内容',
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    })
    return null
  }
  return parsed.data
}
