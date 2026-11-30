import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Header } from './components/Header/Header'
import { Hero } from './components/Hero/Hero'
import { SideMenu } from './components/SideMenu/SideMenu'
import type { SpotHandle } from './components/Spot/Spot'
import { isCookiePolicyPage } from './config/routes'
import { addBootGate, startBootReveal, useBootRevealed } from './lib/boot'
import { loadLocationModal, loadScheduleModal, ScheduleModal } from './lib/lazyModals'
import { afterNextPaint, whenIdle } from './lib/schedule'
import { initSmoothAnchors, scrollToInitialHash } from './lib/smoothScroll'

// Lo que está bajo la primera pantalla va en un chunk aparte (ver BelowFold.tsx); los modales, cada uno en el suyo.
const loadBelowFold = () => import('./components/BelowFold/BelowFold')
const Sections = lazy(() => loadBelowFold().then((m) => ({ default: m.Sections })))
const Partners = lazy(() => loadBelowFold().then((m) => ({ default: m.Partners })))
const Footer = lazy(() => loadBelowFold().then((m) => ({ default: m.Footer })))
const BackToTop = lazy(() => loadBelowFold().then((m) => ({ default: m.BackToTop })))
const loadCookiePolicy = () => import('./components/CookiePolicy/CookiePolicy')
const CookiePolicy = lazy(() => loadCookiePolicy().then((m) => ({ default: m.CookiePolicy })))

const isCookiePolicy = isCookiePolicyPage()
// Llegada con "#seccion": las secciones se montan de inmediato y la pantalla de carga espera a que se salte ahí
const initialHash = location.hash.length > 1

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  // El cronograma se monta en la primera apertura y queda montado (conserva su estado entre aperturas)
  const [scheduleMounted, setScheduleMounted] = useState(false)
  const [spotSoundActive, setSpotSoundActive] = useState(false)
  const spotRef = useRef<SpotHandle>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const menuOpenRef = useRef(menuOpen)
  useEffect(() => {
    menuOpenRef.current = menuOpen
  }, [menuOpen])
  const sectionsMounted = useRef<() => void>(() => {})
  const revealed = useBootRevealed()
  const showBelowFold = revealed || initialHash || isCookiePolicy

  const closeMenu = useCallback(() => {
    setMenuOpen(false)
    menuButtonRef.current?.focus()
  }, [])

  const toggleMenu = useCallback(() => {
    setMenuOpen((open) => !open)
  }, [])

  // Estable (lee el menú por ref): así el header y el footer no se vuelven a renderizar al abrir o cerrar el menú
  const openSchedule = useCallback(() => {
    // El menú debe liberar el foco y el scroll antes de abrir el diálogo.
    if (menuOpenRef.current) closeMenu()
    // El toque solo muestra el estado :active; el diálogo se monta en el cuadro siguiente (INP)
    afterNextPaint(() => {
      setScheduleMounted(true)
      setScheduleOpen(true)
    })
  }, [closeMenu])

  const closeSchedule = useCallback(() => setScheduleOpen(false), [])

  const onSectionsMounted = useCallback(() => {
    if (initialHash) scrollToInitialHash()
    sectionsMounted.current()
  }, [])

  // Desplazamiento suave al elegir una opción del menú, del footer o el logo del header
  useEffect(() => initSmoothAnchors(), [])

  // Arranque: el chunk de las secciones empieza a bajar ya (solo JS; se monta después de la primera pantalla).
  // Corre después de los efectos del hero, que ya registró sus imágenes en la pantalla de carga.
  useEffect(() => {
    if (isCookiePolicy) {
      addBootGate(loadCookiePolicy())
    } else {
      loadBelowFold()
      if (initialHash) addBootGate(new Promise<void>((resolve) => (sectionsMounted.current = resolve)))
    }
    startBootReveal()
  }, [])

  // Con la primera pantalla a la vista, precargar en tiempo libre los modales que se abren desde ella
  useEffect(() => {
    if (!revealed) return
    return whenIdle(() => {
      loadLocationModal()
      loadScheduleModal()
    })
  }, [revealed])

  return (
    <>
      <Header menuOpen={menuOpen} onToggleMenu={toggleMenu} menuButtonRef={menuButtonRef} onOpenSchedule={openSchedule} />
      <SideMenu open={menuOpen} onClose={closeMenu} onOpenSchedule={openSchedule} />

      {isCookiePolicy ? (
        <main>
          <Suspense fallback={null}>
            <CookiePolicy />
            {/* Como en Lolla, los colaboradores cierran la página antes del footer */}
            <div className="bg-ink pt-16 sm:pt-20">
              <Partners />
            </div>
          </Suspense>
        </main>
      ) : (
        <main>
          <Hero />
          {showBelowFold && (
            <Suspense fallback={null}>
              <Sections spotRef={spotRef} onSpotSoundChange={setSpotSoundActive} onMounted={onSectionsMounted} />
            </Suspense>
          )}
        </main>
      )}
      {showBelowFold && (
        <Suspense fallback={null}>
          <Footer onOpenSchedule={openSchedule} />
          <BackToTop soundActive={spotSoundActive} onMute={() => spotRef.current?.mute()} />
        </Suspense>
      )}
      {scheduleMounted && (
        <Suspense fallback={null}>
          <ScheduleModal open={scheduleOpen} onClose={closeSchedule} />
        </Suspense>
      )}
    </>
  )
}

export default App
