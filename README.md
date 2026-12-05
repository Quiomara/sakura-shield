# 🌸 Sakura Shield

**Detecta y oculta datos sensibles en texto, código e imágenes, directamente en tu navegador.**

Sakura Shield te ayuda a revisar qué información quedaría expuesta antes de compartir un archivo, una captura o un fragmento de código. Tú eliges qué ocultar y descargas una copia lista para revisar.

**Demo web:** [Probar Sakura Shield](https://quiomara.github.io/sakura-shield/)

![Vista de Sakura Shield con datos ficticios, un informe de privacidad y una vista previa del texto anonimizado](docs/sakura-shield-demo.png)

## ✨ Características

- **Analizar texto y código.** Pega contenido o abre un archivo UTF-8. La app busca posibles contraseñas, tokens, API keys, correos y celulares colombianos. También detecta nombres, identificaciones y direcciones cuando están etiquetados.
- **Ocultar datos en capturas.** Abre una imagen PNG, JPEG o WebP. El reconocimiento de texto (OCR) en español e inglés propone qué regiones cubrir. Puedes dibujar máscaras adicionales sobre la imagen.
- **Revisar y exportar.** El informe agrupa los hallazgos por categoría. Selecciona qué ocultar y descarga un TXT con los valores reemplazados o un PNG con las máscaras aplicadas a los píxeles.

## 🛠 Tecnologías

### Interfaz y compilación

<p align="left">
  <img src="docs/badges/react.svg" alt="React 19.3.1" height="28">
  <img src="docs/badges/typescript.svg" alt="TypeScript 7.0.2" height="28">
  <img src="docs/badges/vite.svg" alt="Vite 6.4.6" height="28">
</p>

### Procesamiento en el navegador

<p align="left">
  <img src="docs/badges/tesseract.svg" alt="Tesseract.js 6.0.1" height="28">
  <img src="docs/badges/indexeddb.svg" alt="IndexedDB" height="28">
  <img src="docs/badges/poppins.svg" alt="Poppins" height="28">
</p>

| Tecnología | Uso en Sakura Shield |
| --- | --- |
| React y TypeScript | Interfaz, selección de hallazgos y vista previa. |
| Tesseract.js | OCR en español e inglés y ubicación de las palabras en la imagen. |
| Expresiones regulares | Detección de patrones de datos sensibles. |
| Canvas API | Aplicación de máscaras opacas y exportación a PNG. |
| IndexedDB | Almacenamiento de la preferencia de idioma del OCR. |
| Vite y GitHub Actions | Desarrollo, compilación y despliegue estático en GitHub Pages. |
| CSS y Poppins | Paleta Sakura y tipografía servida con la aplicación. |

## 🔒 Procesamiento local

El navegador procesa los archivos localmente y mantiene su contenido en memoria durante la sesión. Los modelos de OCR y la fuente Poppins se sirven junto con la app. Node.js se utiliza para el desarrollo y la compilación.

La detección por patrones y el OCR pueden omitir datos. Revisa toda la copia antes de compartirla. Esta versión admite texto e imágenes. La importación directa de PDF y DOCX queda fuera de su alcance.

## 🚀 Instalación

### Requisitos

- Node.js 22 o superior y npm.
- Git, si vas a clonar el repositorio.

```powershell
git clone https://github.com/Quiomara/sakura-shield.git
cd sakura-shield
npm ci
npm run dev
```

Si descargaste el ZIP, extráelo, abre PowerShell en la carpeta que contiene `package.json` y ejecuta solo `npm ci` y `npm run dev`.

Abre la URL que aparece junto a **Local** y pulsa **Probar ejemplo** para explorar la app con datos ficticios.

## 📁 Estructura del proyecto

```text
sakura-shield/
├── .github/workflows/
│   └── deploy.yml             # Pruebas, compilación y despliegue
├── docs/
│   └── sakura-shield-demo.png  # Captura del ejemplo
├── scripts/
│   ├── detect.test.mjs        # Pruebas de detección y sustitución
│   └── ocr-assets.mjs         # Prepara los recursos locales del OCR
├── src/
│   ├── main.tsx               # Interfaz, revisión y exportación
│   ├── detect.ts              # Patrones de detección y sustitución
│   ├── ocr.ts                 # OCR y coordenadas de los hallazgos
│   ├── preferences.ts         # Preferencia de idioma en IndexedDB
│   └── style.css              # Estilos y paleta Sakura
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 🧪 Pruebas y despliegue

```powershell
npm test
npm run build
npm run preview
```

La compilación genera el sitio estático en `dist/`. El proyecto incluye un flujo de GitHub Actions que ejecuta las pruebas, compila la app y publica el resultado. En el repositorio, selecciona **Settings → Pages → Source → GitHub Actions**. Si ya subiste el código a `main`, puedes iniciar el despliegue desde la pestaña **Actions**.

