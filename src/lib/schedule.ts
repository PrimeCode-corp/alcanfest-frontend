/**
 * Reparto del trabajo en el tiempo, para que los toques respondan rápido (INP) y la carga no compita con
 * la primera pantalla.
 */

/**
 * Corre `fn` después de que el navegador pinte el cuadro actual. En un toque, el evento solo hace lo ligero
 * (el navegador ya puede mostrar el estado :active del botón) y lo pesado (abrir un modal, montar una vista)
 * queda para el cuadro siguiente.
 */
export function afterNextPaint(fn: () => void) {
  requestAnimationFrame(() => setTimeout(fn, 0));
}

/** Corre `fn` cuando el hilo principal esté libre (o al cumplirse `timeout` ms). */
export function whenIdle(fn: () => void, timeout = 2000) {
  if (typeof requestIdleCallback === 'function') {
    const id = requestIdleCallback(fn, { timeout });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(fn, 200);
  return () => clearTimeout(id);
}

/** Promesa que se cumple en el próximo momento libre. */
export const idle = (timeout?: number) => new Promise<void>((resolve) => whenIdle(resolve, timeout));
