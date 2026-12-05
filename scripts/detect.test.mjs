import { test } from 'node:test'
import assert from 'node:assert/strict'
import { detect, redact } from '../src/detect.ts'

test('redacts labeled and recognizable sensitive values', () => {
  const input = 'Nombre: Ángela Ríos\nCorreo: usuario@example.com\nTeléfono: +57 300 123 4567\nAPI_KEY=demo_key\nCédula: 12345678\nDirección: Av. Central 10\nTexto público'
  const findings = detect(input)
  assert.deepEqual(findings.map(item => item.category), ['Nombre', 'Correo', 'Teléfono', 'Credencial', 'Identificación', 'Dirección'])
  assert.equal(redact(input, findings.filter(item => item.category !== 'Correo')).includes('usuario@example.com'), true)
  const output = redact(input, findings)
  for (const value of ['Ángela', 'usuario@example.com', '300 123', 'demo_key', '12345678', 'Central 10']) {
    assert.equal(output.includes(value), false)
  }
  assert.ok(output.endsWith('Texto público'))
})

test('overlapping rules hide the entire value once', () => {
  const input = 'token: ghp_aaaaaaaaaaaaaaaaaaaaaaaa-extra'
  assert.equal(redact(input, detect(input)), 'token: [CREDENCIAL OCULTO]')
})

test('a blank credential field preserves the following line', () => {
  const input = 'password:\ncontenido público'
  assert.equal(redact(input, detect(input)), input)
})

test('quoted passwords with spaces and escaped quotes are removed completely', () => {
  const input = String.raw`password="demo \"with spaces\" example"`
  assert.equal(redact(input, detect(input)), 'password="[CREDENCIAL OCULTO]"')
})
