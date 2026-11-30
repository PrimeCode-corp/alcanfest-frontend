/**
 * Pone en pausa las animaciones decorativas que están fuera de pantalla: marca `data-offscreen` en el elemento
 * y el CSS (index.css) pausa sus animaciones y las de sus ::before/::after.
 *
 * Se reanudan media pantalla antes de que el elemento aparezca y se pausan 2 s después de que sale, para no
 * alternar en cada pequeño scroll. Un solo IntersectionObserver para toda la página.
 */

const PAUSE_DELAY_MS = 2000;

const timers = new WeakMap<Element, ReturnType<typeof setTimeout>>();
let observer: IntersectionObserver | null = null;

function getObserver() {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        clearTimeout(timers.get(target));
        if (isIntersecting) {
          target.removeAttribute('data-offscreen');
        } else {
          timers.set(
            target,
            setTimeout(() => target.setAttribute('data-offscreen', ''), PAUSE_DELAY_MS),
          );
        }
      }
    },
    { rootMargin: '50% 0px' },
  );
  return observer;
}

/** Empieza a pausar `el` fuera de pantalla. Devuelve la función para dejar de hacerlo. */
export function pauseWhenOffscreen(el: Element) {
  const io = getObserver();
  io.observe(el);
  return () => {
    io.unobserve(el);
    clearTimeout(timers.get(el));
    el.removeAttribute('data-offscreen');
  };
}
