import { memo, useEffect, useRef, useState, type RefObject } from 'react'
import { event, schedule } from '../../config/event'
import { cn } from '../../lib/cn'
import { getScrollMax, getScrollY, onPageScroll } from '../../lib/scroller'
import { Img } from '../Img/Img'

type HeaderProps = {
  menuOpen: boolean
  onToggleMenu: () => void
  menuButtonRef: RefObject<HTMLButtonElement | null>
  onOpenSchedule: () => void
}

const bar =
  'absolute left-0 h-[3px] rounded-xs bg-current transition-[translate,rotate,opacity,width] duration-300 ease-snap'

export const Header = memo(function Header({ menuOpen, onToggleMenu, menuButtonRef, onOpenSchedule }: HeaderProps) {
  const [scrolled, setScrolled] = useState(false)
  const progressRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const raf = { id: 0 }
    // Recorrido máximo: se mide solo cuando cambia el alto del contenido. Leerlo en cada cuadro de scroll obligaba
    // al navegador a recalcular el layout ahí mismo.
    let max = getScrollMax()
    const content = new ResizeObserver(() => {
      max = getScrollMax()
    })
    const root = document.getElementById('root')
    if (root) content.observe(root)

    // Progreso de lectura: se escribe directo en el estilo (sin re-render en cada scroll)
    const updateProgress = () => {
      raf.id = 0
      const progress = max > 0 ? Math.min(getScrollY() / max, 1) : 0
      progressRef.current?.style.setProperty('scale', `${progress} 1`)
    }

    const onScroll = () => {
      setScrolled(getScrollY() > 24)
      if (!raf.id) raf.id = requestAnimationFrame(updateProgress)
    }

    const onResize = () => {
      max = getScrollMax()
      onScroll()
    }

    onScroll()
    const offScroll = onPageScroll(onScroll)
    window.addEventListener('resize', onResize)
    return () => {
      offScroll()
      window.removeEventListener('resize', onResize)
      content.disconnect()
      cancelAnimationFrame(raf.id)
    }
  }, [])

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 h-(--header-h) bg-lime text-ink transition-shadow duration-250 ease-snap',
        (scrolled || menuOpen) && 'shadow-[0_8px_0_var(--color-ink)]',
      )}
    >
      <div className="grid h-full grid-cols-[auto_1fr_auto] items-center gap-3 px-(--gutter) sm:gap-4 xl:grid-cols-[1fr_auto_1fr]">
        {/* Botón de menú */}
        <button
          ref={menuButtonRef}
          type="button"
          className="group inline-flex cursor-pointer items-center gap-3 justify-self-start px-1 py-2.5 font-bold"
          aria-expanded={menuOpen}
          aria-controls="side-menu"
          onClick={onToggleMenu}
        >
          <span className="relative h-[18px] w-7" aria-hidden="true">
            <span
              className={cn(
                bar,
                'top-0 w-full group-aria-expanded:translate-y-[7.5px] group-aria-expanded:rotate-45',
              )}
            />
            <span className={cn(bar, 'top-[7.5px] w-[70%] group-hover:w-full group-aria-expanded:opacity-0')} />
            <span
              className={cn(
                bar,
                'top-[15px] w-[85%] group-hover:w-full group-aria-expanded:w-full group-aria-expanded:-translate-y-[7.5px] group-aria-expanded:-rotate-45',
              )}
            />
          </span>
          <span className="max-sm:hidden">{menuOpen ? 'Cerrar' : 'Menú'}</span>
        </button>

        {/* Logo + línea + fecha y lugar */}
        <div className="flex items-center gap-[18px] justify-self-center">
          <a href="/#inicio" className="block leading-none">
            {/* Copia de 360 px para celular (a 3× se dibuja a ~300 px). index.html la precarga con el mismo
                srcset y sizes */}
            <Img
              src={event.logo}
              srcSet={`${event.logoSmall} 360w, ${event.logo} 720w`}
              sizes="(min-width: 640px) 150px, 102px"
              alt={`${event.name} ${event.edition}, ${event.tagline.toLowerCase()}. Ir al inicio`}
              width={720}
              height={355}
              className="block h-[calc(var(--header-h)-14px)] w-auto transition-opacity duration-300 ease-snap"
            />
          </a>
          <p className="my-3.5 hidden flex-col items-start justify-center self-stretch border-l-3 border-ink pl-[18px] font-display text-[1.1rem] leading-none font-extrabold whitespace-nowrap text-paper xl:flex">
            <span className="bg-magenta px-2 pt-1 pb-[3px]">{event.dates}</span>
            <span className="bg-ink px-2 pt-1 pb-[3px]">
              {event.venue}, {event.city}
            </span>
          </p>
        </div>

        {/* Cronograma siempre visible; contacto por WhatsApp desde sm. */}
        <div className="flex items-center gap-2.5 justify-self-end">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-controls="schedule-modal"
            onClick={onOpenSchedule}
            className="inline-block cursor-pointer border-2 border-ink bg-paper px-3.5 py-2 text-sm font-bold whitespace-nowrap text-ink shadow-[3px_3px_0_var(--color-ink)] transition-[translate,box-shadow] duration-150 ease-snap hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--color-ink)] sm:px-5 sm:py-3 sm:text-base"
          >
            {schedule.label}
          </button>
          <a
            href={event.contactUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden border-2 border-ink bg-magenta px-5 py-3 text-base font-bold whitespace-nowrap text-paper no-underline shadow-[3px_3px_0_var(--color-ink)] transition-[translate,box-shadow] duration-150 ease-snap hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_var(--color-ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_var(--color-ink)] sm:inline-block"
          >
            Contáctanos
          </a>
        </div>
      </div>

      {/* Barra de progreso del scroll: va sobre la línea negra inferior del header */}
      <div
        ref={progressRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-full h-[8px] origin-left bg-magenta"
        style={{ scale: '0 1' }}
      />
    </header>
  )
})
