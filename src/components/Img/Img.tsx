import { useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type Ref } from 'react';
import { cn } from '../../lib/cn';
import { pauseWhenOffscreen } from '../../lib/offscreenPause';

/**
 * `<img>` que aparece al terminar de descargarse, en vez de dibujarse a medias.
 * Pensado para conexiones lentas: mientras la imagen baja queda transparente
 * (utilidad `img-in`) y, si su hueco lleva `img-slot`, ahí se ve el esqueleto.
 *
 * `data-loaded` es lo que revela la imagen y apaga el esqueleto. Se marca:
 * - al disparar `load`;
 * - al montar, si la imagen ya estaba en caché (`complete`): ahí `load` no vuelve a disparar;
 * - al fallar la descarga, para no dejar el hueco animándose para siempre.
 *
 * La transición la pone cada componente en su `className` (`transition-opacity`,
 * o `opacity` dentro de un `transition-[…]`), porque varias imágenes animan
 * además otras propiedades y una transición propia aquí las pisaría.
 *
 * Formatos: va dentro de un <picture> que ofrece primero el AVIF (mismo nombre, extensión .avif; los genera el
 * script de imágenes junto a cada WebP de public/img) y deja el WebP de respaldo. `sources` agrega variantes por
 * media query (p. ej. el recorte vertical para celular), cada una también en AVIF y WebP.
 *
 * `predecode`: la imagen se descarga y decodifica en tiempo libre antes de aparecer (ver lib/predecode.ts).
 */
type Source = { media?: string; srcSet: string; sizes?: string };

type ImgProps = Omit<ComponentProps<'img'>, 'ref' | 'onLoad' | 'onError'> & {
  ref?: Ref<HTMLImageElement | null>;
  sources?: Source[];
  predecode?: boolean;
};

/** "x-800.webp 800w, x-1254.webp 1254w" → mismo srcset en .avif */
const toAvif = (srcSet: string) => srcSet.replace(/\.webp\b/g, '.avif');
const isWebp = (srcSet: string) => /\.webp\b/.test(srcSet);

export function Img({ ref: outerRef, className, sources = [], predecode, ...rest }: ImgProps) {
  const ref = useRef<HTMLImageElement>(null);
  useImperativeHandle(outerRef, () => ref.current as HTMLImageElement, []);
  const [loaded, setLoaded] = useState(false);
  const markLoaded = () => setLoaded(true);

  useEffect(() => {
    if (ref.current?.complete) setLoaded(true);
  }, []);

  // Mientras carga, el barrido del hueco (img-slot) se pausa si está fuera de pantalla
  useEffect(() => {
    const slot = ref.current?.closest('.img-slot');
    if (loaded || !slot) return;
    return pauseWhenOffscreen(slot);
  }, [loaded]);

  const { src, srcSet, sizes } = rest;
  const main = srcSet ?? src;

  return (
    <picture className='contents'>
      {sources.map((source) => [
        isWebp(source.srcSet) && (
          <source
            key={`${source.media}-avif`}
            type='image/avif'
            media={source.media}
            srcSet={toAvif(source.srcSet)}
            sizes={source.sizes}
          />
        ),
        <source
          key={`${source.media}-base`}
          media={source.media}
          srcSet={source.srcSet}
          sizes={source.sizes}
        />,
      ])}
      {main && isWebp(main) && <source type='image/avif' srcSet={toAvif(main)} sizes={sizes} />}
      <img
        decoding='async'
        {...rest}
        ref={ref}
        onLoad={markLoaded}
        onError={markLoaded}
        data-loaded={loaded ? '' : undefined}
        data-predecode={predecode ? '' : undefined}
        className={cn('img-in', className)}
      />
    </picture>
  );
}
