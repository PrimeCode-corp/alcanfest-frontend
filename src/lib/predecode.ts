import { idle } from './schedule';

/**
 * Descarga y decodifica en tiempo libre, de a una y en el orden de la página, las imágenes marcadas con
 * `data-predecode` (prop `predecode` de `Img`). Son las que cambian con el scroll (fondos y collages de
 * Experiences, fotos de "¿Qué es?"): si se decodifican recién al aparecer, ese cuadro tarda y el scroll da un tirón.
 *
 * Se saltan las que no se muestran en este tamaño de pantalla (p. ej. las de desktop en celular). Con "ahorro de
 * datos" o red 2G no se hace nada: las imágenes bajan recién al acercarse, como siempre.
 * Devuelve una función para cancelar.
 */
export function predecodeImages(root: ParentNode = document) {
  let cancelled = false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
    .connection;
  if (connection?.saveData || /2g/.test(connection?.effectiveType ?? '')) return () => {};

  (async () => {
    const images = Array.from(root.querySelectorAll<HTMLImageElement>('img[data-predecode]'));
    for (const img of images) {
      await idle(3000);
      if (cancelled) return;
      if (img.checkVisibility && !img.checkVisibility()) continue;
      if (img.loading === 'lazy') img.loading = 'eager';
      await img.decode().catch(() => {});
    }
  })();

  return () => {
    cancelled = true;
  };
}
