// Rutas de la web. Van aparte de los textos (cookiePolicy.ts) para que la primera pantalla sepa en qué página está
// sin cargar esos textos, que van en otro chunk.

export const COOKIE_POLICY_PATH = '/politica-de-cookies';

/** Sin router: los dos hosts devuelven index.html para cualquier ruta, así que basta mirar la URL al cargar. */
export const isCookiePolicyPage = () => window.location.pathname.replace(/\/+$/, '') === COOKIE_POLICY_PATH;
