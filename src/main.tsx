import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { detect, redact, type Box, type Finding } from './detect'
import { scanImage } from './ocr'
import { languagePreference } from './preferences'
import '@fontsource/poppins/latin-400.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import './style.css'

const sample = 'Nombre: Camila Ejemplo\nCorreo: camila@example.com\nCelular: +57 300 555 0142\nCédula: 1020304050\nDirección: Calle de Ejemplo 12\nAPI_KEY=demo_no_es_una_clave_real\n\nLa reunión quedó agendada para el lunes.'
const textExtensions = /\.(txt|md|csv|json|log|env|js|ts|tsx|py|yaml|yml|xml|html|sql)$/i
const imageExtensions = /\.(png|jpe?g|webp)$/i
const boxBetween = (a: { x: number; y: number }, b: { x: number; y: number }): Box => ({
  x0: Math.floor(Math.min(a.x, b.x)), y0: Math.floor(Math.min(a.y, b.y)),
  x1: Math.ceil(Math.max(a.x, b.x)), y1: Math.ceil(Math.max(a.y, b.y)),
})

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

function draw(canvas: HTMLCanvasElement, image: ImageBitmap, boxes: Box[]) {
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas no disponible')
  canvas.width = image.width
  canvas.height = image.height
  context.drawImage(image, 0, 0)
  context.fillStyle = '#101522'
  for (const box of boxes) {
    context.fillRect(box.x0 - 3, box.y0 - 3, box.x1 - box.x0 + 6, box.y1 - box.y0 + 6)
  }
}

function App() {
  const [mode, setMode] = useState<'text' | 'image'>('text')
  const [source, setSource] = useState('')
  const [name, setName] = useState('')
  const [language, setLanguage] = useState('spa+eng')
  const [image, setImage] = useState<ImageBitmap>()
  const [findings, setFindings] = useState<Finding[]>([])
  const [selected, setSelected] = useState(new Set<number>())
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [showValues, setShowValues] = useState(false)
  const [draft, setDraft] = useState<Box>()
  const canvas = useRef<HTMLCanvasElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const included = findings.filter(item => selected.has(item.id))
  const output = redact(source, included)
  const counts = findings.reduce<Record<string, number>>((all, item) => {
    all[item.category] = (all[item.category] ?? 0) + 1
    return all
  }, {})

  useEffect(() => { void languagePreference().then(setLanguage).catch(() => {}) }, [])
  useEffect(() => () => image?.close(), [image])
  useEffect(() => {
    if (canvas.current && image) {
      const boxes = included.flatMap(item => item.boxes ?? [])
      draw(canvas.current, image, draft ? [...boxes, draft] : boxes)
    }
  }, [image, findings, selected, draft])

  function resetReview() {
    setFindings([])
    setSelected(new Set())
    setDone(false)
    setShowValues(false)
    setError('')
    setDraft(undefined)
  }

  function applyResults(result: Finding[]) {
    setFindings(result)
    setSelected(new Set(result.map(item => item.id)))
    setDone(true)
  }

  async function load(file: File) {
    setBusy(true)
    setProgress(0)
    resetReview()
    setImage(undefined)
    setName('')
    setSource('')
    try {
      if (imageExtensions.test(file.name)) {
        if (file.size > 20 * 1024 * 1024) throw new Error('El límite por imagen es de 20 MB.')
        const bitmap = await createImageBitmap(file)
        if (bitmap.width * bitmap.height > 16_000_000) {
          bitmap.close()
          throw new Error('El límite por imagen es de 16 megapíxeles.')
        }
        setMode('image')
        setImage(bitmap)
        setName(file.name)
        try {
          const normalized = document.createElement('canvas')
          draw(normalized, bitmap, [])
          const blob = await new Promise<Blob | null>(resolve => normalized.toBlob(resolve, 'image/png'))
          if (!blob) throw new Error('Conversión no disponible')
          const result = await scanImage(new File([blob], 'captura.png', { type: 'image/png' }), language, setProgress)
          setSource(result.text)
          applyResults(result.findings)
          if (!result.text.trim()) setError('El OCR no encontró texto. Puedes dibujar máscaras manualmente.')
        } catch {
          setError('El OCR no pudo leer la imagen. Puedes dibujar máscaras manualmente.')
          setDone(true)
        }
      } else {
        if (!textExtensions.test(file.name) && file.name !== '.env') throw new Error('Usa un archivo de texto o una imagen PNG, JPEG o WebP.')
        if (file.size > 1024 * 1024) throw new Error('El límite por archivo de texto es de 1 MB.')
        const content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
        if (content.includes('\0')) throw new Error('El archivo debe contener texto UTF-8.')
        setName(file.name)
        setMode('text')
        setSource(content)
        applyResults(detect(content))
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo abrir el archivo.')
    } finally {
      setBusy(false)
    }
  }

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const element = event.currentTarget
    const rect = element.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(element.width, (event.clientX - rect.left) / rect.width * element.width)),
      y: Math.max(0, Math.min(element.height, (event.clientY - rect.top) / rect.height * element.height)),
    }
  }

  function finishMask(event: PointerEvent<HTMLCanvasElement>) {
    if (!start.current) return
    const box = boxBetween(start.current, point(event))
    start.current = null
    setDraft(undefined)
    if (box.x1 - box.x0 < 2 || box.y1 - box.y0 < 2) return
    const id = (findings.at(-1)?.id ?? -1) + 1
    setFindings([...findings, { id, category: 'Manual', start: 0, end: 0, boxes: [box] }])
    setSelected(new Set([...selected, id]))
  }

  function exportResult() {
    if (mode === 'text') {
      download(new Blob([output], { type: 'text/plain;charset=utf-8' }), 'anonimizado.txt')
      return
    }
    if (!image) return
    const exported = document.createElement('canvas')
    draw(exported, image, included.flatMap(item => item.boxes ?? []))
    exported.toBlob(blob => {
      if (blob) download(blob, 'anonimizado.png')
      else setError('No se pudo exportar el PNG.')
    }, 'image/png')
  }

  function switchMode(next: 'text' | 'image') {
    if (mode === next) return
    resetReview()
    setImage(undefined)
    setSource('')
    setName('')
    setMode(next)
  }

  return <div className="shell">
    <header className="top"><div className="brand"><span className="brand-icon" aria-hidden="true">◈</span> PrivacyShield</div><span className="local"><i /> Procesamiento local</span></header>
    <main>
      <section className="intro">
        <h1>Anonimiza antes<br />de <em>compartir.</em></h1>
        <p>Detecta credenciales y datos personales en textos, código y capturas. Revisa los hallazgos y descarga una copia con los datos ocultos.</p>
      </section>
      <div className="workspace">
        <section className="panel">
          <div className="section-heading"><h2>Contenido</h2><button className="link" disabled={busy} onClick={() => { switchMode('text'); resetReview(); setName(''); setSource(sample); applyResults(detect(sample)) }}>Probar ejemplo</button></div>
          <div className="tabs" aria-label="Tipo de contenido">
            <button aria-pressed={mode === 'text'} disabled={busy} onClick={() => switchMode('text')}>Texto o código</button>
            <button aria-pressed={mode === 'image'} disabled={busy} onClick={() => switchMode('image')}>Imagen</button>
          </div>
          {mode === 'text' ? <textarea aria-label="Texto o código original" maxLength={1_048_576} disabled={busy} spellCheck={false} placeholder="Pega aquí el contenido que quieres analizar…" value={source} onChange={event => { resetReview(); setName(''); setSource(event.target.value) }} /> :
            image ? <div className="image-preview"><canvas ref={canvas} aria-label="Vista previa de la imagen con máscaras" onPointerDown={event => {
              if (busy || event.button !== 0) return
              start.current = point(event)
              event.currentTarget.setPointerCapture(event.pointerId)
            }} onPointerMove={event => { if (start.current) setDraft(boxBetween(start.current, point(event))) }} onPointerUp={finishMask} onPointerCancel={() => { start.current = null; setDraft(undefined) }} /><p>Arrastra sobre la imagen para agregar una máscara.</p></div> :
              <div className="empty-image"><p>Selecciona una captura o foto.</p><small>PNG, JPEG o WebP · Hasta 20 MB y 16 megapíxeles</small></div>}
          {mode === 'image' && <label className="language">Idioma del OCR <select value={language} disabled={busy} onChange={event => {
            setLanguage(event.target.value)
            void languagePreference(event.target.value).catch(() => {})
          }}><option value="spa+eng">Español e inglés</option><option value="spa">Español</option><option value="eng">Inglés</option></select></label>}
          {name && <p className="file-name">{name}</p>}
          <input ref={input} type="file" hidden onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void load(file) }} />
          <div className="actions">
            <button className="secondary" disabled={busy} onClick={() => input.current?.click()}>Abrir archivo</button>
            {mode === 'text' && <button className="primary" disabled={busy || !source.trim()} onClick={() => applyResults(detect(source))}>Analizar texto</button>}
          </div>
          {busy && <p role="status">{progress ? 'Reconociendo texto · ' + Math.round(progress * 100) + '%' : 'Preparando archivo…'}</p>}
          {error && <p className="error" role="alert">{error}</p>}
        </section>
        <section className="panel review">
          <div className="section-heading"><h2>Informe de privacidad</h2>{done && <span className="count">{findings.length} hallazgos</span>}</div>
          {!done ? <div className="review-empty"><span aria-hidden="true">◎</span><p>Aquí podrás revisar qué datos ocultar antes de exportar.</p></div> :
            <>
              <p className="summary" aria-live="polite">{included.length} de {findings.length} hallazgos seleccionados para ocultar.</p>
              {!!findings.length && <div className="tags">{Object.entries(counts).map(([category, count]) => <span key={category}>{category} · {count}</span>)}</div>}
              <p className="note">{findings.some(item => item.category === 'Credencial') ? 'Riesgo alto por posibles credenciales. ' : ''}La detección por patrones y OCR puede omitir datos. Revisa la copia completa.</p>
              {!!findings.length && <>
                <button className="link reveal" onClick={() => setShowValues(!showValues)}>{showValues ? 'Ocultar valores' : 'Mostrar valores originales'}</button>
                <ul className="findings">{findings.map(item => <li key={item.id}>
                  <label><input type="checkbox" checked={selected.has(item.id)} onChange={() => {
                    const next = new Set(selected)
                    if (next.has(item.id)) next.delete(item.id)
                    else next.add(item.id)
                    setSelected(next)
                  }} /><span>{item.category}</span><code>{item.category === 'Manual' ? 'Máscara dibujada' : showValues ? source.slice(item.start, item.end) : '••••••••'}</code></label>
                </li>)}</ul>
              </>}
              {mode === 'text' && <label className="result">Vista previa anonimizada<textarea readOnly value={output} spellCheck={false} /></label>}
              <button className="primary export" disabled={busy} onClick={exportResult}>Descargar {mode === 'text' ? 'TXT' : 'PNG'}</button>
            </>}
        </section>
      </div>
    </main>
    <footer>Los archivos y los hallazgos se procesan en este navegador. Solo se guarda tu preferencia de idioma.</footer>
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
