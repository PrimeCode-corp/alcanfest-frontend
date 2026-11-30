import { useSyncExternalStore } from 'react';

/**
 * Pantalla de carga (`#boot` en index.html, con estilos en línea para verse antes que el CSS y el JS).
 *
 * Se retira cuando están el CSS, las fuentes de la primera pantalla y las imágenes que registró la primera
 * pantalla (`addBootGate`), ya decodificadas: así el hero aparece entero y sin saltos de fuente. Nunca espera
 * más de MAX_WAIT_MS desde el inicio de la navegación (salvo al CSS: sin él la página se vería rota).
 */

declare global {
  interface Window {
    /** Lo crea el script de index.html; se cumple cuando la hoja de estilos (cargada sin bloquear) ya se aplicó. */
    __bootCss?: Promise<void>;
  }
}

const MAX_WAIT_MS = 3000;
const FADE_MS = 350; // igual a la transición de #boot en index.html

/** Se cumple con el CSS aplicado. En desarrollo Vite inyecta los estilos desde el JS, así que ya están. */
export const cssReady = (): Promise<void> =>
  import.meta.env.DEV ? Promise.resolve() : (window.__bootCss ?? Promise.resolve());

const gates: Promise<unknown>[] = [];
let started = false;
let revealed = false;
const listeners = new Set<() => void>();

/** Registra algo que la pantalla de carga debe esperar. Llamarlo antes de `startBootReveal`. */
export function addBootGate(gate: Promise<unknown>) {
  gates.push(gate.catch(() => {}));
}

/** Espera la imagen ya descargada y decodificada (lista para pintarse sin trabajo extra). */
export function addBootImage(img: HTMLImageElement | null) {
  if (img) addBootGate(img.decode());
}

function hide() {
  if (revealed) return;
  revealed = true;
  // Momento en que la página se ve: con la pantalla de carga encima, el LCP del navegador no lo refleja
  performance.mark('alcanfest:visible');
  const boot = document.getElementById('boot');
  if (boot) {
    boot.classList.add('out');
    setTimeout(() => boot.remove(), FADE_MS);
  }
  listeners.forEach((listener) => listener());
}

/** Empieza a esperar las condiciones registradas y retira la pantalla de carga. Solo actúa la primera vez. */
export function startBootReveal() {
  if (started) return;
  started = true;

  const fonts = Promise.all(
    ['900 1em "Big Shoulders Display"', '700 1em Figtree'].map((font) => document.fonts?.load(font)),
  ).catch(() => {});
  const cap = new Promise((resolve) => setTimeout(resolve, Math.max(0, MAX_WAIT_MS - performance.now())));

  // Un cuadro de margen para que React haya pintado antes de destapar
  Promise.race([Promise.all([fonts, ...gates]), cap]).then(() => requestAnimationFrame(hide));
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** `true` desde que se retira la pantalla de carga. */
export const useBootRevealed = () => useSyncExternalStore(subscribe, () => revealed);
