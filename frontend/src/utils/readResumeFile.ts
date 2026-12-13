const MAX_FILE_SIZE = 10 * 1024 * 1024
const MAX_PDF_PAGES = 20
const pdfAssets = import.meta.glob<string>(
  ['/node_modules/pdfjs-dist/cmaps/*.bcmap', '/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}'],
  { query: '?url&no-inline', import: 'default', eager: true },
)

class PdfInputError extends Error {}

async function readPdf(file: File): Promise<string> {
  const { getDocument, GlobalWorkerOptions, PasswordException } = await import('pdfjs-dist')
  const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  GlobalWorkerOptions.workerSrc = workerUrl

  const task = getDocument({
    data: await file.arrayBuffer(),
    cMapPacked: true,
    useWorkerFetch: false,
    useWasm: false,
    BinaryDataFactory: class {
      async fetch({ kind, filename }: { kind: string; filename: string }) {
        const directory = kind === 'cMapUrl' ? 'cmaps' : 'standard_fonts'
        const url = pdfAssets['/node_modules/pdfjs-dist/' + directory + '/' + filename]
        if (!url) throw new Error('PDF resource unavailable')
        const response = await fetch(url)
        if (!response.ok) throw new Error('PDF resource unavailable')
        return new Uint8Array(await response.arrayBuffer())
      }
    },
  })

  const timeout = window.setTimeout(() => void task.destroy().catch(() => {}), 15000)
  try {
    const pdf = await task.promise
    if (pdf.numPages > MAX_PDF_PAGES) throw new PdfInputError('请上传 20 页以内的简历 PDF。')

    const pages: string[] = []
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber)
      const { items } = await page.getTextContent()
      const text = items.map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : ''))
      pages.push(text.join('').trim())
      page.cleanup()
    }
    const text = pages.filter(Boolean).join('\n\n')
    if (!text)
      throw new PdfInputError('这个 PDF 没有可选中的文字。请粘贴简历文字，或上传文字版 PDF。')
    return text
  } catch (error) {
    if (error instanceof PasswordException) {
      throw new Error('这个 PDF 有密码保护。请上传解锁后的副本，或直接粘贴文字。', { cause: error })
    }
    if (error instanceof PdfInputError) throw error
    throw new Error('无法读取这个 PDF。请检查文件能否正常打开，或直接粘贴简历文字。', {
      cause: error,
    })
  } finally {
    window.clearTimeout(timeout)
    await task.destroy().catch(() => {})
  }
}

export async function readResumeFile(file: File, maxLength: number): Promise<string> {
  if (file.size > MAX_FILE_SIZE) throw new Error('文件超过 10 MB，请压缩后重试。')

  const extension = file.name.split('.').at(-1)?.toLowerCase()
  let content: string
  switch (extension) {
    case 'pdf':
      content = await readPdf(file)
      break
    case 'txt':
    case 'md':
      try {
        content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
      } catch (error) {
        throw new Error('无法读取这个文本文件。请以 UTF-8 编码保存后重试。', { cause: error })
      }
      break
    default:
      throw new Error('请选择 PDF、TXT 或 Markdown 文件。')
  }

  const text = content.trim()
  if (!text) throw new Error('文件里没有简历文字。')
  if (text.length > maxLength) {
    throw new Error('简历文字超过 ' + maxLength.toLocaleString() + ' 字。请缩短文件内容后重试。')
  }
  return text
}
