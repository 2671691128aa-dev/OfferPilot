import { Response } from 'express'
import { ZodType } from 'zod'
import { streamAI } from './aiService'

export function parseAIOutput<T>(raw: string, schema: ZodType<T>): T {
  const content = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()
  const parsed = schema.safeParse(JSON.parse(content))
  if (!parsed.success) {
    throw new Error('AI 返回内容不符合预期格式')
  }
  return parsed.data
}

export function respondAIError(res: Response, route: string, error: unknown) {
  console.error(`[${route}]`, error instanceof Error ? error.name : 'UnknownError')
  if (res.headersSent) return res.end()
  return res.status(502).json({
    success: false,
    message: 'AI 服务暂时无法完成请求，请稍后重试',
  })
}

export async function sendAIStream<T>(
  res: Response,
  systemPrompt: string,
  userPrompt: string,
  schema: ZodType<T>,
  transform?: (data: T) => unknown,
): Promise<void> {
  const controller = new AbortController()
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(60_000)])
  res.on('close', () => {
    if (!res.writableEnded) controller.abort()
  })

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  res.flushHeaders()

  let fullText = ''
  try {
    for await (const chunk of streamAI(systemPrompt, userPrompt, signal)) {
      fullText += chunk
      res.write(`data: ${JSON.stringify({ type: 'chunk', content: chunk })}\n\n`)
    }

    if (controller.signal.aborted) return
    const parsed = parseAIOutput(fullText, schema)
    const data = transform ? transform(parsed) : parsed
    res.write(`data: ${JSON.stringify({ type: 'done', data })}\n\n`)
  } catch (error) {
    if (!controller.signal.aborted) {
      console.error('[AI stream]', error instanceof Error ? error.name : 'UnknownError')
      res.write(
        `data: ${JSON.stringify({ type: 'error', message: 'AI 暂时无法生成有效结果，请重试' })}\n\n`,
      )
    }
  } finally {
    if (!res.writableEnded) res.end()
  }
}
