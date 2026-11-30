import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * La hoja de estilos no bloquea la primera pintura: se pide con `preload` y se aplica al llegar (`onload`). Mientras
 * tanto se ve la pantalla de carga de index.html (estilos en línea) y main.tsx espera a `__bootCssDone` para montar
 * React, así la página nunca se pinta sin estilos. Sin JS, el <noscript> la carga normal.
 */
function nonBlockingCss(): Plugin {
  return {
    name: 'alcanfest:non-blocking-css',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (html) =>
        html.replace(/<link rel="stylesheet" crossorigin href="([^"]+\.css)">/g, (_, href: string) =>
          [
            `<link rel="preload" as="style" crossorigin href="${href}" onload="this.onload=this.onerror=null;this.rel='stylesheet';__bootCssDone()" onerror="this.onload=this.onerror=null;this.rel='stylesheet';__bootCssDone()">`,
            `<noscript><link rel="stylesheet" crossorigin href="${href}"></noscript>`,
          ].join('\n    '),
        ),
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), nonBlockingCss()],
  build: {
    // Ningún archivo se incrusta en el JS/CSS como data URI (por defecto, los menores de 4 KB): las fuentes y
    // cualquier imagen importada quedan como archivos con hash, cacheables aparte y precargables desde index.html.
    assetsInlineLimit: 0,
  },
})
