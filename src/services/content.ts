/**
 * Capa de contenido basada en archivos.
 *
 * Reemplaza a `strapi.ts`: los datos viven en `content/` (en el repositorio) y
 * `scripts/build-content.mjs` los compila a JSON estático en `public/content/`
 * durante el build. Las funciones mantienen las mismas firmas que antes.
 */

export interface DesktopApp {
    documentId: string;
    appId: string;
    label: string;
    iconName: string;
    iconColor?: string;
    actionType?: string | null;
    actionTarget?: string | null;
    showInDock: boolean | null;
    locale?: string;
}

export interface TopBarItem {
    documentId: string;
    label: string;
    category?: string;
    url?: string;
    href?: string;
    iconName?: string;
    iconColor?: string;
    locale?: string;
}

export interface Project {
    documentId: string;
    title: string;
    slug: string;
    description?: string;
    githuburl?: string;
    githubUrl?: string;
    coverimage?: unknown;
    coverImageUrl?: string;
    iconName?: string;
    iconColor?: string;
    locale?: string;
    category?: string;
}

export interface BlogPostMeta {
    slug: string;
    title: string;
    date: string; // YYYY-MM-DD
    summary: string;
    tags: string[];
    cover: string | null;
    readingMinutes: number;
    /** true si no existe traducción y se muestra la versión en español */
    fallback: boolean;
}

export interface BlogPost extends BlogPostMeta {
    body: string;
}

// Alias para no tocar los componentes existentes
export type StrapiDesktopApp = DesktopApp;
export type StrapiTopBarItem = TopBarItem;
export type StrapiProject = Project;
export type GroupedTopBarItems = Record<string, TopBarItem[]>;

async function load<T>(file: string, fallback: T): Promise<T> {
    try {
        const res = await fetch(`/content/${file}`, { cache: 'no-cache' });
        if (!res.ok) {
            console.warn(`[content] ${file}: ${res.status}`);
            return fallback;
        }
        return (await res.json()) as T;
    } catch (err) {
        console.error(`[content] ${file}:`, err);
        return fallback;
    }
}

export const getDesktopApps = (locale: string) => load<DesktopApp[]>(`apps.${locale}.json`, []);
export const getTopBarItems = (locale: string) => load<TopBarItem[]>(`topbar.${locale}.json`, []);
export const getProjects = (locale: string) => load<Project[]>(`projects.${locale}.json`, []);
export const getBlogIndex = (locale: string) => load<BlogPostMeta[]>(`blog/index.${locale}.json`, []);
export const getBlogPost = (locale: string, slug: string) =>
    load<BlogPost | null>(`blog/${locale}/${encodeURIComponent(slug)}.json`, null);

export function groupTopBarItemsByMenu(items: TopBarItem[]): GroupedTopBarItems {
    return items.reduce<GroupedTopBarItems>((acc, item) => {
        const key = item.category ?? 'misc';
        (acc[key] ??= []).push(item);
        return acc;
    }, {});
}

/** Las imágenes ya vienen como URL absoluta o ruta de /public. */
export function getStrapiMediaUrl(media: unknown): string | null {
    return typeof media === 'string' && media ? media : null;
}
