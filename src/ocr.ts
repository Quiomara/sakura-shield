import { detect, type Box } from './detect'

export async function scanImage(file: File, language: string, onProgress: (progress: number) => void) {
  const { createWorker } = await import('tesseract.js')
  const root = new URL(import.meta.env.BASE_URL + 'ocr/', document.baseURI).href
  const worker = await createWorker(language, 1, {
    workerPath: root + 'worker.min.js',
    corePath: root + 'core',
    langPath: root + 'lang',
    workerBlobURL: false,
    cacheMethod: 'none',
    logger: event => {
      if (event.status === 'recognizing text') onProgress(event.progress)
    },
  })
  try {
    const { data } = await worker.recognize(file, {}, { blocks: true })
    let text = ''
    const words: { start: number; end: number; box: Box }[] = []
    for (const block of data.blocks ?? []) {
      for (const paragraph of block.paragraphs) {
        for (const line of paragraph.lines) {
          for (const word of line.words) {
            if (text && !text.endsWith('\n')) text += ' '
            const start = text.length
            text += word.text
            words.push({ start, end: text.length, box: word.bbox })
          }
          text += '\n'
        }
      }
    }
    const findings = detect(text).map(item => ({
      ...item,
      boxes: words.filter(word => item.start < word.end && item.end > word.start).map(word => word.box),
    }))
    return { text, findings }
  } finally {
    await worker.terminate()
  }
}
