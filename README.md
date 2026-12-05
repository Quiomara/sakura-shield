# 🌸 Sakura Shield

**Detecta y oculta datos sensibles en texto, código e imágenes, directamente en tu navegador.**

Sakura Shield te ayuda a revisar qué información quedaría expuesta antes de compartir un archivo, una captura o un fragmento de código. Tú eliges qué ocultar y descargas una copia lista para revisar.

**Demo web:** pendiente de publicación en GitHub Pages.

![Vista de Sakura Shield con datos ficticios, un informe de privacidad y una vista previa del texto anonimizado](docs/sakura-shield-demo.png)

## Qué puedes hacer

- **Analizar texto y código.** Pega contenido o abre un archivo UTF-8. La app busca posibles contraseñas, tokens, API keys, correos y celulares colombianos. También detecta nombres, identificaciones y direcciones cuando están etiquetados.
- **Ocultar datos en capturas.** Abre una imagen PNG, JPEG o WebP. El reconocimiento de texto (OCR) en español e inglés propone qué regiones cubrir. Puedes dibujar máscaras adicionales sobre la imagen.
- **Revisar y exportar.** El informe agrupa los hallazgos por categoría. Selecciona qué ocultar y descarga un TXT con los valores reemplazados o un PNG con las máscaras aplicadas a los píxeles.

## Cómo funciona

**React y TypeScript** gestionan la interfaz. **Tesseract.js** reconoce texto en las imágenes y devuelve la ubicación de cada palabra. Las **expresiones regulares** identifican patrones sensibles. **IndexedDB** conserva la preferencia de idioma del OCR.

El navegador procesa los archivos localmente y mantiene su contenido en memoria durante la sesión. Los modelos de OCR y la fuente **Poppins** se sirven junto con la app. La interfaz usa la paleta Sakura, con rosa pastel, rosa suave, rosa profundo y verde Sakura.

La detección por patrones y el OCR pueden omitir datos. Revisa toda la copia antes de compartirla. Esta versión admite texto e imágenes. La importación directa de PDF y DOCX queda fuera de su alcance.

## Ejecutar en local

Necesitas **Node.js 22 o superior**. Abre la terminal en la carpeta que contiene `package.json` y ejecuta:

```powershell
npm ci
npm run dev
```

Abre la URL que aparece junto a **Local** y pulsa **Probar ejemplo** para explorar la app con datos ficticios.

## Pruebas y despliegue

```powershell
npm test
npm run build
npm run preview
```

La compilación genera el sitio estático en `dist/`. El proyecto incluye un flujo de GitHub Actions que ejecuta las pruebas, compila la app y publica el resultado. En el repositorio, selecciona **Settings → Pages → Source → GitHub Actions**. Si ya subiste el código a `main`, puedes iniciar el despliegue desde la pestaña **Actions**.
