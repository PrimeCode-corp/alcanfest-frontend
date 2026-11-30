import { memo, useEffect, useState, type Ref } from 'react';
import { loadFlyerCarouselModal, loadFlyerModal, loadRosterModal } from '../../lib/lazyModals';
import { predecodeImages } from '../../lib/predecode';
import { afterNextPaint, whenIdle } from '../../lib/schedule';
import { About } from '../About/About';
import { Experiences } from '../Experiences/Experiences';
import { Merch } from '../Merch/Merch';
import { Partners } from '../Partners/Partners';
import { Spot, type SpotHandle } from '../Spot/Spot';
import { Updates } from '../Updates/Updates';

/*
 * Todo lo que está bajo la primera pantalla, en un chunk aparte (App lo carga con React.lazy). Así el JS inicial
 * solo trae header, menú y hero. App lo empieza a descargar al arrancar y lo monta cuando la primera pantalla
 * ya se ve; aquí las secciones se montan de a una por cuadro, para no bloquear el hilo principal de una vez.
 *
 * Nada de la primera pantalla debe importar de este módulo ni de sus secciones: lo volvería a meter en el JS inicial.
 */

export { BackToTop } from '../BackToTop/BackToTop';
export { Footer } from '../Footer/Footer';
export { Partners };

type SectionsProps = {
  spotRef: Ref<SpotHandle>;
  onSpotSoundChange: (active: boolean) => void;
  /** Se llama una vez, con todas las secciones montadas. */
  onMounted: () => void;
};

const SECTION_COUNT = 6;

// memo: App cambia de estado (menú, sonido del spot…) y las secciones no dependen de eso
export const Sections = memo(function Sections({ spotRef, onSpotSoundChange, onMounted }: SectionsProps) {
  const [count, setCount] = useState(1);

  useEffect(() => {
    if (count < SECTION_COUNT) {
      afterNextPaint(() => setCount((n) => n + 1));
      return;
    }
    onMounted();
    // Con todo montado: precargar los modales y decodificar las imágenes que cambian con el scroll, en tiempo libre
    const cancelModals = whenIdle(() => {
      loadFlyerModal();
      loadFlyerCarouselModal();
      loadRosterModal();
    });
    let cancelPredecode = () => {};
    const cancelIdle = whenIdle(() => {
      cancelPredecode = predecodeImages();
    });
    return () => {
      cancelModals();
      cancelIdle();
      cancelPredecode();
    };
  }, [count, onMounted]);

  const sections = [
    <Merch key='merch' />,
    <About key='about' />,
    <Spot key='spot' ref={spotRef} onSoundChange={onSpotSoundChange} />,
    <Experiences key='experiences' />,
    <Updates key='updates' />,
    <Partners key='partners' />,
  ];

  return <>{sections.slice(0, count)}</>;
});
