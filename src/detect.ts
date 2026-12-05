export type Category = 'Credencial' | 'Correo' | 'Teléfono' | 'Identificación' | 'Nombre' | 'Dirección' | 'Manual'
export type Box = { x0: number; y0: number; x1: number; y1: number }
export type Finding = { id: number; category: Category; start: number; end: number; boxes?: Box[] }

const rules: [Category, RegExp][] = [
  ['Credencial', /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[\w]{20,}|sk-(?:proj-)?[\w-]{20,}|AKIA[A-Z0-9]{16}|eyJ[\w-]+\.[\w-]+\.[\w-]+)\b/g],
  ['Credencial', /\b(?:password|passwd|contrase(?:ñ|n)a|api[_ -]?key|access[_ -]?token|token|secret|client[_ -]?secret)\b["']?[ \t]*[:=][ \t]*(?<quote>["'])(?<value>(?:\\[^\r\n]|(?!\k<quote>)[^\\\r\n])+)\k<quote>/giu],
  ['Credencial', /(?:\b(?:password|passwd|contrase(?:ñ|n)a|api[_ -]?key|access[_ -]?token|token|secret|client[_ -]?secret)\b["']?[ \t]*[:=][ \t]*["']?|\bBearer[ \t]+)(?<value>[^\s"'<>;,]+)/giu],
  ['Correo', /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu],
  ['Identificación', /\b(?:c[eé]dula|documento(?: de identidad)?|pasaporte|dni|c\.c\.)\s*[:#]?\s*(?<value>[a-z]?\d(?:[. -]?\d){5,11})\b/giu],
  ['Nombre', /\b(?:nombre(?: completo)?|titular)[ \t]*[:=][ \t]*(?<value>[\p{L}]+(?:[ \t]+[\p{L}]+){0,7})/giu],
  ['Dirección', /(?:^|[^\p{L}])(?:direcci[oó]n|domicilio)\s*[:=][ \t]*(?<value>[^\r\n;]+)/gimu],
  ['Teléfono', /(?<![\w.])(?:\+57[ -]?)?3\d{2}[ -]?\d{3}[ -]?\d{4}(?![\w.])/g],
  ['Teléfono', /\b(?:tel[eé]fono|celular|m[oó]vil|tel\.)[ \t]*[:#]?[ \t]*(?<value>\+?\d(?:[ ()-]?\d){6,14})\b/giu],
]

export function detect(text: string): Finding[] {
  const matches = rules.flatMap(([category, rule], priority) =>
    Array.from(text.matchAll(rule), match => {
      const value = match.groups?.value ?? match[0]
      const start = match.index! + match[0].lastIndexOf(value)
      return { category, start, end: start + value.length, priority }
    }),
  ).sort((a, b) => a.start - b.start || a.priority - b.priority)

  const merged: typeof matches = []
  for (const match of matches) {
    const last = merged.at(-1)
    if (last && match.start < last.end) {
      last.end = Math.max(last.end, match.end)
      if (match.priority < last.priority) {
        last.category = match.category
        last.priority = match.priority
      }
    } else merged.push(match)
  }
  return merged.map(({ category, start, end }, id) => ({ category, start, end, id }))
}

export function redact(text: string, findings: Finding[]): string {
  let cursor = 0
  let output = ''
  for (const item of findings) {
    if (item.start < cursor) continue
    output += text.slice(cursor, item.start) + '[' + item.category.toUpperCase() + ' OCULTO]'
    cursor = item.end
  }
  return output + text.slice(cursor)
}
