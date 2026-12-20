'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Battery, Wifi, Menu, X, LayoutGrid, Info, SlidersHorizontal, MonitorPlay, XCircle, ChevronDown } from 'lucide-react';
import { useOS } from '@/context/OSContext';
import { useLanguage, type Language } from '@/context/LanguageContext';
import AboutWindow from './apps/AboutWindow';
import DisplayOptionsWindow from './apps/DisplayOptionsWindow';
import PdfViewerApp from './apps/PdfViewerApp';
import AllAppsWindow from './apps/AllAppsWindow';
import {
    getTopBarItems,
    groupTopBarItemsByMenu,
    type StrapiTopBarItem,
    type GroupedTopBarItems,
} from '@/services/content';
import { getIconComponent } from '@/utils/iconMapper';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { parsePath } from '@/lib/routes';

/** Altura de la barra de estado (sin contar el área segura del notch) */
export const STATUS_BAR_HEIGHT = 32;

const MENU_ORDER = ['products', 'pricing', 'docs', 'community', 'company', 'more'];

const LANGUAGES: Array<{ code: Language; label: string; flag: string }> = [
    { code: 'es', label: 'Español', flag: '🇨🇱' },
    { code: 'en', label: 'English', flag: '🇺🇸' },
    { code: 'ja', label: '日本語', flag: '🇯🇵' },
];

/** Categoría desplegable de la hoja del menú */
function Collapsible({
    title,
    open,
    onToggle,
    children,
}: {
    title: string;
    open: boolean;
    onToggle: () => void;
    children: React.ReactNode;
}) {
    return (
        <section>
            <button
                onClick={onToggle}
                aria-expanded={open}
                className="w-full flex items-center justify-between px-1 py-2 text-[11px] uppercase tracking-wider font-semibold text-os-text/60 active:opacity-60"
            >
                {title}
                <ChevronDown size={16} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence initial={false}>
                {open && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                    >
                        <div className="pt-1 pb-1">{children}</div>
                    </motion.div>
                )}
            </AnimatePresence>
        </section>
    );
}

/**
 * Barra superior para móvil y tablet: delgada como la barra de estado de iOS.
 * Los menús del escritorio (Aplicaciones, Documentos, Redes...) viven en una hoja inferior.
 */
export default function MobileStatusBar() {
    const { windows, openWindow, closeAllWindows, setIsScreensaverActive } = useOS();
    const { t, language, setLanguage } = useLanguage();

    const [sheetOpen, setSheetOpen] = useState(false);
    // categorías desplegadas; se conservan al cerrar y reabrir el menú
    const [openSections, setOpenSections] = useState<Set<string>>(new Set());
    const isOpen = (id: string) => openSections.has(id);
    const toggle = (id: string) =>
        setOpenSections((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    const [time, setTime] = useState('');
    const [menus, setMenus] = useState<GroupedTopBarItems>({});

    useEffect(() => {
        const update = () =>
            setTime(new Date().toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' }));
        update();
        const id = setInterval(update, 15000);
        return () => clearInterval(id);
    }, [language]);

    useEffect(() => {
        let cancelled = false;
        getTopBarItems(language).then((items) => {
            if (!cancelled) setMenus(groupTopBarItemsByMenu(items));
        });
        return () => {
            cancelled = true;
        };
    }, [language]);

    const keys = Object.keys(menus);
    const orderedKeys = [...MENU_ORDER.filter((k) => keys.includes(k)), ...keys.filter((k) => !MENU_ORDER.includes(k))];

    const menuLabel = (key: string) => {
        const tKey = `topbar.${key}`;
        const translated = t(tKey);
        return translated !== tKey ? translated : key.charAt(0).toUpperCase() + key.slice(1);
    };

    // ventanas abiertas desde el menú: al volver atrás desde la última, se reabre el menú
    const isMobile = useIsMobile();
    const menuOrigin = useRef<Set<string>>(new Set());
    const prevIds = useRef<string[]>([]);
    useEffect(() => {
        const ids = windows.map((w) => w.id);
        const closed = prevIds.current.filter((id) => !ids.includes(id));
        prevIds.current = ids;
        const fromMenu = closed.filter((id) => menuOrigin.current.has(id));
        fromMenu.forEach((id) => menuOrigin.current.delete(id));
        if (isMobile && fromMenu.length > 0 && windows.every((w) => w.minimized)) setSheetOpen(true);
    }, [windows, isMobile]);

    /** Cierra la hoja y ejecuta la acción; si abre una ventana, se indica su id para volver al menú */
    const run = (action: () => void, windowId?: string) => {
        setSheetOpen(false);
        if (windowId) menuOrigin.current.add(windowId);
        action();
    };

    const openLink = (item: StrapiTopBarItem) => {
        const link = item.href || (item as any).url;
        if (!link || link === '#') return;
        const internal = link.startsWith('/') ? parsePath(link.split('?')[0]).appId : null;
        if (internal) {
            // ruta interna (p. ej. /blog): se abre la ventana en vez de recargar la página
            menuOrigin.current.add(`window-${internal}`);
            window.dispatchEvent(new CustomEvent('os:open-app', { detail: { appId: internal } }));
        } else if (link.toLowerCase().endsWith('.pdf')) {
            openWindow(`pdf-${item.documentId}`, item.label, <PdfViewerApp pdfUrl={link} title={item.label} />, {
                size: { width: 750, height: 850 },
            });
        } else if (link.startsWith('http')) {
            window.open(link, '_blank', 'noopener,noreferrer');
        } else {
            window.location.href = link;
        }
    };

    const rowClass =
        'w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-os-bg/60 active:bg-os-hover text-left text-[15px] font-medium transition-colors';

    return (
        <>
            <div
                className="fixed top-0 inset-x-0 z-[9999] flex items-end justify-between px-4 bg-os-titlebar/80 backdrop-blur-md border-b border-os-border text-os-titlebar-text select-none"
                style={{ height: `calc(${STATUS_BAR_HEIGHT}px + env(safe-area-inset-top))`, paddingTop: 'env(safe-area-inset-top)' }}
            >
                <div className="flex items-center gap-2 h-[32px]">
                    <button
                        onClick={() => setSheetOpen(true)}
                        aria-label={t('mobile.menu')}
                        className="flex items-center justify-center w-8 h-7 -ml-2 rounded-md active:bg-os-hover"
                    >
                        <Menu size={18} />
                    </button>
                    <span className="text-[13px] font-semibold tabular-nums">{time}</span>
                </div>
                <div className="flex items-center gap-2 h-[32px]">
                    <span className="text-[11px] font-bold uppercase opacity-70">{language}</span>
                    <Wifi size={15} />
                    <Battery size={17} />
                </div>
            </div>

            <AnimatePresence>
                {sheetOpen && (
                    <motion.div
                        className="fixed inset-0 z-[10001] flex items-end bg-black/45"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSheetOpen(false)}
                    >
                        <motion.div
                            className="w-full max-h-[82vh] overflow-y-auto rounded-t-3xl bg-os-panel text-os-panel-text border-t border-os-border shadow-2xl"
                            style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
                            drag="y"
                            dragConstraints={{ top: 0, bottom: 0 }}
                            dragElastic={{ top: 0, bottom: 0.6 }}
                            onDragEnd={(_, info) => {
                                if (info.offset.y > 90 || info.velocity.y > 500) setSheetOpen(false);
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="sticky top-0 z-10 bg-os-panel pt-2 pb-2">
                                <div className="mx-auto h-1.5 w-10 rounded-full bg-os-text/25" />
                                <div className="flex items-center justify-between px-5 pt-3">
                                    <span className="text-lg font-bold">J.OS</span>
                                    <button
                                        onClick={() => setSheetOpen(false)}
                                        aria-label={t('mobile.close')}
                                        className="w-8 h-8 flex items-center justify-center rounded-full bg-os-bg/70 active:bg-os-hover"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            </div>

                            <div className="px-4 space-y-2">
                                {/* Idioma */}
                                <section>
                                    <h3 className="px-1 mb-2 text-[11px] uppercase tracking-wider font-semibold text-os-text/50">
                                        {t('mobile.language')}
                                    </h3>
                                    <div className="grid grid-cols-3 gap-2">
                                        {LANGUAGES.map((l) => (
                                            <button
                                                key={l.code}
                                                onClick={() => setLanguage(l.code)}
                                                className={`py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                                                    language === l.code
                                                        ? 'bg-os-accent text-white border-os-accent'
                                                        : 'bg-os-bg/60 border-os-border active:bg-os-hover'
                                                }`}
                                            >
                                                <span className="mr-1">{l.flag}</span>
                                                {l.label}
                                            </button>
                                        ))}
                                    </div>
                                </section>

                                {/* Sistema */}
                                <Collapsible title={t('mobile.system')} open={isOpen('system')} onToggle={() => toggle('system')}>
                                    <div className="space-y-2">
                                        <button
                                            className={rowClass}
                                            onClick={() =>
                                                run(
                                                    () =>
                                                        openWindow(
                                                            'all-apps',
                                                            t('topbar.explore_apps').replace('{count}', '10'),
                                                            <AllAppsWindow />,
                                                            { size: { width: 560, height: 520 } },
                                                        ),
                                                    'all-apps',
                                                )
                                            }
                                        >
                                            <LayoutGrid size={18} className="text-[#f54e00]" />
                                            {t('topbar.explore_apps').replace('{count}', '10')}
                                        </button>
                                        <button
                                            className={rowClass}
                                            onClick={() =>
                                                run(
                                                    () =>
                                                        openWindow('about-website', t('topbar.about_website'), <AboutWindow />, {
                                                            size: { width: 340, height: 600 },
                                                        }),
                                                    'about-website',
                                                )
                                            }
                                        >
                                            <Info size={18} className="text-os-text/70" />
                                            {t('topbar.about_website')}
                                        </button>
                                        <button
                                            className={rowClass}
                                            onClick={() =>
                                                run(
                                                    () =>
                                                        openWindow(
                                                            'window-display-options',
                                                            t('topbar.display_options'),
                                                            <DisplayOptionsWindow />,
                                                            { size: { width: 650, height: 600 } },
                                                        ),
                                                    'window-display-options',
                                                )
                                            }
                                        >
                                            <SlidersHorizontal size={18} className="text-os-text/70" />
                                            {t('topbar.display_options')}
                                        </button>
                                        <button className={rowClass} onClick={() => run(() => setIsScreensaverActive(true))}>
                                            <MonitorPlay size={18} className="text-os-text/70" />
                                            {t('topbar.start_screensaver')}
                                        </button>
                                        {windows.length > 0 && (
                                            <button
                                                className={rowClass}
                                                onClick={() => {
                                                    menuOrigin.current.clear();
                                                    run(closeAllWindows);
                                                }}
                                            >
                                                <XCircle size={18} className="text-red-500" />
                                                {t('topbar.close_all_windows')}
                                            </button>
                                        )}
                                    </div>
                                </Collapsible>

                                {/* Menús dinámicos (Aplicaciones, Documentos, Redes...) */}
                                {orderedKeys.map((key) => (
                                    <Collapsible key={key} title={menuLabel(key)} open={isOpen(key)} onToggle={() => toggle(key)}>
                                        <div className="space-y-2">
                                            {(menus[key] ?? []).map((item) => {
                                                const Icon = item.iconName ? getIconComponent(item.iconName) : null;
                                                return (
                                                    <button
                                                        key={item.documentId}
                                                        className={rowClass}
                                                        onClick={() => run(() => openLink(item), `pdf-${item.documentId}`)}
                                                    >
                                                        {Icon && (
                                                            <Icon
                                                                size={18}
                                                                strokeWidth={1.75}
                                                                className={item.iconColor ?? 'text-os-text/70'}
                                                            />
                                                        )}
                                                        {item.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </Collapsible>
                                ))}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
