'use client';

import { useSyncExternalStore } from 'react';

/**
 * Navegación "atrás" interna de las ventanas en móvil.
 * Una app con vista de detalle (proyecto abierto, juego elegido...) registra aquí
 * cómo volver a su lista; la barra de navegación de la ventana lo usa en su botón ‹.
 */
export interface MobileBackEntry {
    goBack: () => void;
}

const entries = new Map<string, MobileBackEntry>();
const listeners = new Set<() => void>();

export function setMobileBack(appId: string, entry: MobileBackEntry | null) {
    if (entry) entries.set(appId, entry);
    else if (!entries.delete(appId)) return;
    listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function useMobileBack(appId: string | null): MobileBackEntry | undefined {
    return useSyncExternalStore(
        subscribe,
        () => (appId ? entries.get(appId) : undefined),
        () => undefined,
    );
}
