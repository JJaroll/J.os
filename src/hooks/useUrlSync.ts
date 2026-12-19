'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useOS } from '@/context/OSContext';
import { buildPath, parsePath, windowIdToAppId } from '@/lib/routes';

/** Una ventana avisa de su sub-ruta (artículo o proyecto abierto) */
export const SUBPATH_EVENT = 'os:subpath';
/** El historial (atrás/adelante) pide a una ventana abierta cambiar de sub-ruta */
export const NAVIGATE_SUB_EVENT = 'os:navigate-sub';

export function reportSubpath(appId: string, sub: string | null, title?: string) {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent(SUBPATH_EVENT, { detail: { appId, sub, title } }));
}

const SITE_NAME = 'Jarol Espinoza';
const HOME_TITLE = 'Jarol Espinoza | QA & AI Engineer | J.OS';

interface UseUrlSyncOptions {
    /** true cuando ya están cargadas las apps del escritorio */
    appsReady: boolean;
    /** abre (o enfoca) la app; devuelve false si no existe */
    openApp: (appId: string, sub?: string | null) => boolean;
}

/**
 * Mantiene la URL igual a la ventana en primer plano:
 *  - abrir una ventana hace push de /<app>[/<sub>]; sin ventanas, la URL es "/".
 *  - al cargar la página (o con atrás/adelante) se abre la app que indica la URL.
 *  - los enlaces antiguos /?app=<id> se convierten en la ruta limpia.
 */
export function useUrlSync({ appsReady, openApp }: UseUrlSyncOptions) {
    const { windows, closeWindow } = useOS();

    const [initialHandled, setInitialHandled] = useState(false);
    const [subVersion, setSubVersion] = useState(0);
    const subpaths = useRef<Record<string, string | null>>({});
    const subTitles = useRef<Record<string, string | undefined>>({});
    const replaceNext = useRef(false);

    // referencias a lo último, para los listeners
    const windowsRef = useRef(windows);
    windowsRef.current = windows;
    const closeRef = useRef(closeWindow);
    closeRef.current = closeWindow;
    const openRef = useRef(openApp);
    openRef.current = openApp;

    // sub-rutas que reportan las ventanas
    useEffect(() => {
        const onSub = (e: Event) => {
            const { appId, sub, title } = (e as CustomEvent<{ appId: string; sub: string | null; title?: string }>).detail;
            if (subpaths.current[appId] === sub && subTitles.current[appId] === title) return;
            subpaths.current[appId] = sub;
            subTitles.current[appId] = title;
            setSubVersion((v) => v + 1);
        };
        window.addEventListener(SUBPATH_EVENT, onSub);
        return () => window.removeEventListener(SUBPATH_EVENT, onSub);
    }, []);

    // apertura inicial desde la URL (ruta limpia o /?app=<id>)
    useEffect(() => {
        if (initialHandled || !appsReady) return;
        let { appId, sub } = parsePath(window.location.pathname);
        if (!appId) {
            const params = new URLSearchParams(window.location.search);
            const legacy = params.get('app');
            if (legacy) {
                appId = legacy;
                sub = params.get('post');
                replaceNext.current = true;
            }
        }
        if (appId) {
            const opened = openRef.current(appId, sub);
            if (!opened) replaceNext.current = true;
            else if (sub) subpaths.current[appId] = sub;
        }
        setInitialHandled(true);
    }, [appsReady, initialHandled]);

    // ventana → URL
    useEffect(() => {
        if (!initialHandled) return;

        const visible = windows.filter((w) => !w.minimized);
        const top = visible.reduce<(typeof visible)[number] | null>(
            (best, w) => (!best || w.zIndex > best.zIndex ? w : best),
            null,
        );

        let target = '/';
        let title = HOME_TITLE;
        if (top) {
            const appId = windowIdToAppId(top.id);
            if (!appId) return; // ventana sin ruta (visor de PDF, etc.): no se toca la URL
            const sub = subpaths.current[appId] ?? null;
            target = buildPath(appId, sub);
            const pageTitle = (sub && subTitles.current[appId]) || top.title.replace(/ - App$/, '');
            title = `${pageTitle} | ${SITE_NAME}`;
        }
        // el servidor solo fija el título al cargar la página; aquí lo seguimos al navegar
        document.title = title;

        const hasLegacyQuery = new URLSearchParams(window.location.search).has('app');
        if (window.location.pathname === target && !hasLegacyQuery) return;
        const method = replaceNext.current ? 'replaceState' : 'pushState';
        replaceNext.current = false;
        window.history[method](null, '', target);
    }, [windows, subVersion, initialHandled]);

    // atrás / adelante → ventanas
    const onPopState = useCallback(() => {
        const { appId, sub } = parsePath(window.location.pathname);
        if (!appId) {
            windowsRef.current.forEach((w) => closeRef.current(w.id));
            return;
        }
        const alreadyOpen = windowsRef.current.some((w) => windowIdToAppId(w.id) === appId);
        if (alreadyOpen && (subpaths.current[appId] ?? null) !== sub) {
            window.dispatchEvent(new CustomEvent(NAVIGATE_SUB_EVENT, { detail: { appId, sub } }));
        }
        openRef.current(appId, sub);
    }, []);

    useEffect(() => {
        window.addEventListener('popstate', onPopState);
        return () => window.removeEventListener('popstate', onPopState);
    }, [onPopState]);
}
