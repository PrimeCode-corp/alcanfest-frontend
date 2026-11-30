/**
 * Quién hace scroll en la página.
 *
 * Normalmente es el documento (`window.scrollY`). En los visores dentro de apps (WhatsApp, Instagram, Facebook…)
 * el script de index.html marca `<html class="in-app">` y el que se desplaza es el `<body>` (ver index.css): así la
 * barra de la app no se oculta ni cambia el alto de la página en pleno scroll. Todo lo que lee o mueve el scroll
 * pasa por aquí para funcionar igual en los dos modos.
 */

export const inAppScroll = document.documentElement.classList.contains('in-app');

const element = (): HTMLElement =>
  inAppScroll ? document.body : ((document.scrollingElement as HTMLElement | null) ?? document.documentElement);

/** Posición vertical del scroll, en px. */
export const getScrollY = () => (inAppScroll ? document.body.scrollTop : window.scrollY);

/** Máximo scroll posible, en px. */
export const getScrollMax = () => {
  const el = element();
  return el.scrollHeight - (inAppScroll ? el.clientHeight : window.innerHeight);
};

/** Salta (sin animación) a una posición vertical. */
export const setScrollY = (y: number) => {
  if (inAppScroll) document.body.scrollTop = y;
  else window.scrollTo(0, y);
};

/** Escucha el scroll de la página. Devuelve la función para dejar de escuchar. */
export function onPageScroll(listener: () => void) {
  const target: EventTarget = inAppScroll ? document.body : window;
  target.addEventListener('scroll', listener, { passive: true });
  return () => target.removeEventListener('scroll', listener);
}
