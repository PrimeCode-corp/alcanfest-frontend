/**
 * Panel de rendimiento para probar en un teléfono real (también dentro del visor de WhatsApp, Instagram…),
 * donde no hay DevTools. Muestra:
 * - fps del último segundo y el peor segundo desde que se tocó "reiniciar";
 * - cuadros largos (Long Animation Frames, > 50 ms): cuántos y el más largo, y el último con su causa principal;
 * - cambios de tamaño de la ventana (la barra de la app que se oculta los provoca) y el alto actual;
 * - el modo de scroll (documento o <body>, en visores de apps).
 *
 * Solo existe con VITE_PERF_PANEL=1 al compilar (ver main.tsx), p. ej. `VITE_PERF_PANEL=1 npm run build`, o
 * como variable de build de QA en Cloudflare. Se toca para reiniciar los contadores.
 * Va en DOM plano, sin React, para no medir su propio render.
 */

type LoafEntry = PerformanceEntry & {
  blockingDuration?: number;
  scripts?: { invoker?: string; sourceURL?: string; duration: number }[];
};

export function mountPerfPanel() {
  const panel = document.createElement('div');
  panel.setAttribute('aria-hidden', 'true');
  Object.assign(panel.style, {
    position: 'fixed',
    left: '4px',
    bottom: '4px',
    zIndex: '2147483647',
    padding: '6px 8px',
    font: '11px/1.35 ui-monospace, monospace',
    color: '#7ac51b',
    background: 'rgba(0,0,0,0.8)',
    border: '1px solid #7ac51b',
    whiteSpace: 'pre',
    maxWidth: '96vw',
    overflow: 'hidden',
    cursor: 'pointer',
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.append(panel);

  const state = { frames: 0, fps: 0, worstFps: Infinity, longCount: 0, longMax: 0, lastLong: '', resizes: 0 };
  const reset = () => Object.assign(state, { worstFps: Infinity, longCount: 0, longMax: 0, lastLong: '', resizes: 0 });
  panel.addEventListener('click', reset);

  let windowStart = performance.now();
  const tick = (now: number) => {
    state.frames++;
    if (now - windowStart >= 1000) {
      state.fps = Math.round((state.frames * 1000) / (now - windowStart));
      // Las pestañas en segundo plano bajan a 0 fps: no cuentan
      if (document.visibilityState === 'visible') state.worstFps = Math.min(state.worstFps, state.fps);
      state.frames = 0;
      windowStart = now;
      render();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const onLong = (entry: LoafEntry) => {
    state.longCount++;
    state.longMax = Math.max(state.longMax, Math.round(entry.duration));
    const top = entry.scripts?.toSorted((a, b) => b.duration - a.duration)[0];
    const source = top ? `${top.invoker ?? ''} ${top.sourceURL?.split('/').pop() ?? ''}`.trim() : 'estilo/layout/pintura';
    state.lastLong = `${Math.round(entry.duration)} ms · ${source}`.slice(0, 60);
  };
  const type = PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame') ? 'long-animation-frame' : 'longtask';
  new PerformanceObserver((list) => list.getEntries().forEach((e) => onLong(e as LoafEntry))).observe({ type, buffered: true });

  window.addEventListener('resize', () => {
    state.resizes++;
    render();
  });

  const render = () => {
    const inApp = document.documentElement.classList.contains('in-app');
    const visible = performance.getEntriesByName('alcanfest:visible')[0]?.startTime;
    panel.textContent = [
      `visible a los ${visible ? `${Math.round(visible)} ms` : '-'}`,
      `fps ${state.fps}  peor ${state.worstFps === Infinity ? '-' : state.worstFps}`,
      `${type === 'longtask' ? 'tareas' : 'cuadros'} largos ${state.longCount}  máx ${state.longMax} ms`,
      state.lastLong && `último ${state.lastLong}`,
      `resize ${state.resizes}  ${innerWidth}×${innerHeight}  vp ${window.__vp?.s ?? '-'}/${window.__vp?.l ?? '-'}`,
      `scroll ${inApp ? 'body (visor de app)' : 'documento'}`,
    ]
      .filter(Boolean)
      .join('\n');
  };
  render();
}
