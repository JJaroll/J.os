/**
 * Rutas del escritorio: cada app tiene una URL propia (/proyectos, /blog, ...).
 * Las apps con sub-ruta (proyectos y blog) admiten /proyectos/<slug> y /blog/<slug>.
 * Este módulo lo usan tanto el cliente (sincronizar la URL con las ventanas)
 * como el servidor (rutas estáticas, metadatos, sitemap).
 */

export const APP_ROUTES: Record<string, string> = {
    games: 'juegos',
    projects: 'proyectos',
    gallery: 'galeria',
    browser: 'navegador',
    trash: 'papelera',
    terminal: 'terminal',
    settings: 'ajustes',
    readme: 'readme',
    contact: 'contacto',
    music: 'musica',
    blog: 'blog',
};

export const ROUTE_TO_APP: Record<string, string> = Object.fromEntries(
    Object.entries(APP_ROUTES).map(([appId, route]) => [route, appId]),
);

/** Apps cuya ventana tiene un segundo nivel (/<app>/<slug>) */
export const SUBPATH_APPS = new Set(['projects', 'blog']);

/** id de ventana ("window-projects", "window-display-options") → id de app, o null si no tiene ruta */
export function windowIdToAppId(windowId: string): string | null {
    const raw = windowId.replace(/^window-/, '');
    if (raw === 'display-options') return 'settings';
    return APP_ROUTES[raw] ? raw : null;
}

export function buildPath(appId: string, sub?: string | null): string {
    const route = APP_ROUTES[appId];
    if (!route) return '/';
    return sub && SUBPATH_APPS.has(appId) ? `/${route}/${encodeURIComponent(sub)}` : `/${route}`;
}

/** "/proyectos/cicada" → { appId: "projects", sub: "cicada" }; "/" → { appId: null, sub: null } */
export function parsePath(pathname: string): { appId: string | null; sub: string | null } {
    const parts = pathname.split('/').filter(Boolean);
    const appId = parts[0] ? ROUTE_TO_APP[parts[0]] ?? null : null;
    if (!appId) return { appId: null, sub: null };
    const sub = parts[1] && SUBPATH_APPS.has(appId) ? safeDecode(parts[1]) : null;
    return { appId, sub };
}

function safeDecode(value: string): string {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}
