import { cpSync, mkdirSync } from 'node:fs'
mkdirSync('public/ocr/core', { recursive: true })
mkdirSync('public/ocr/lang', { recursive: true })
cpSync('node_modules/tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js')
for (const kind of ['lstm', 'simd-lstm']) {
  const file = 'tesseract-core-' + kind + '.wasm.js'
  cpSync('node_modules/tesseract.js-core/' + file, 'public/ocr/core/' + file)
}
for (const lang of ['eng', 'spa']) {
  const file = lang + '.traineddata.gz'
  cpSync('node_modules/@tesseract.js-data/' + lang + '/4.0.0_best_int/' + file, 'public/ocr/lang/' + file)
}
