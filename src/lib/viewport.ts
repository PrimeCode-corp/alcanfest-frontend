/**
 * Alto de pantalla estable, en px: el mismo que usan las variables CSS --vh-s (100svh) y --vh-l (100lvh).
 * Los mide el script en línea de index.html (window.__vp) y solo cambian con el ancho de la ventana en celular,
 * no cuando la barra del navegador o de la app se oculta. Los cálculos de scroll de las secciones usan este valor
 * en vez de `window.innerHeight` para coincidir con el CSS.
 */

declare global {
  interface Window {
    __vp?: { s: number; l: number };
  }
}

/** Equivale a 100svh. */
export const viewportHeight = () => window.__vp?.s || window.innerHeight;
