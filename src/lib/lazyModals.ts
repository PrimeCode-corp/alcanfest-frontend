import { lazy } from 'react';

/*
 * Modales, cada uno en su propio chunk: ninguno hace falta para la primera pantalla. `load*` descarga el chunk
 * (para precargarlo en tiempo libre antes de que se abra); el componente lazy lo usa al montarse.
 * Van en un archivo aparte de los componentes para no romper el refresco en caliente de Vite.
 */

export const loadLocationModal = () => import('../components/LocationModal/LocationModal');
export const loadScheduleModal = () => import('../components/ScheduleModal/ScheduleModal');
export const loadFlyerModal = () => import('../components/FlyerModal/FlyerModal');
export const loadFlyerCarouselModal = () => import('../components/FlyerModal/FlyerCarouselModal');
export const loadRosterModal = () => import('../components/RosterModal/RosterModal');

export const LocationModal = lazy(() => loadLocationModal().then((m) => ({ default: m.LocationModal })));
export const ScheduleModal = lazy(() => loadScheduleModal().then((m) => ({ default: m.ScheduleModal })));
export const FlyerModal = lazy(() => loadFlyerModal().then((m) => ({ default: m.FlyerModal })));
export const FlyerCarouselModal = lazy(() =>
  loadFlyerCarouselModal().then((m) => ({ default: m.FlyerCarouselModal })),
);
export const RosterModal = lazy(() => loadRosterModal().then((m) => ({ default: m.RosterModal })));
