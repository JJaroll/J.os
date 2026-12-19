import fs from 'node:fs';
import path from 'node:path';
import { APP_ROUTES } from '@/lib/routes';
import type { BlogPost, BlogPostMeta, DesktopApp, Project } from '@/services/content';

/**
 * Lectura de contenido en el servidor (build / render estático).
 * Lee los JSON que genera scripts/build-content.mjs en public/content/.
 */

const ROOT = path.join(process.cwd(), 'public', 'content');
const LOCALES = ['es', 'en', 'ja'] as const;
export const SITE_URL = 'https://www.jjaroll.dev';

function readJson<T>(file: string, fallback: T): T {
    try {
        return JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')) as T;
    } catch {
        return fallback;
    }
}

export const getApps = () => readJson<DesktopApp[]>('apps.es.json', []);
export const getProjectsEs = () => readJson<Project[]>('projects.es.json', []);

/** Artículos publicados en español (idioma base del sitio) */
export const getBlogIndexEs = () => readJson<BlogPostMeta[]>('blog/index.es.json', []);

/** Todos los slugs de artículos de cualquier idioma, sin repetir */
function allBlogSlugs(): string[] {
    const slugs = new Set<string>();
    for (const locale of LOCALES) {
        readJson<BlogPostMeta[]>(`blog/index.${locale}.json`, []).forEach((p) => slugs.add(p.slug));
    }
    return Array.from(slugs);
}

export const getBlogPostEs = (slug: string) =>
    readJson<BlogPost | null>(`blog/es/${encodeURIComponent(slug)}.json`, null);

/** Segmentos de ruta válidos: [] (inicio), ['proyectos'], ['proyectos','cicada'], ['blog','hola-mundo'], ... */
export function listRoutes(): string[][] {
    const routes: string[][] = [[]];
    for (const route of Object.values(APP_ROUTES)) routes.push([route]);
    getProjectsEs().forEach((p) => routes.push([APP_ROUTES.projects, p.slug]));
    allBlogSlugs().forEach((slug) => routes.push([APP_ROUTES.blog, slug]));
    return routes;
}

export interface RouteMeta {
    kind: 'home' | 'app' | 'project' | 'post';
    appId?: string;
    title?: string;
    description: string;
    path: string;
    project?: Project;
    post?: BlogPost;
}

const HOME_DESCRIPTION =
    'Explora J.OS: el ecosistema de Jarol Espinoza. Ingeniero especializado en QA Automation e Inteligencia Artificial.';

export function getRouteMeta(segments: string[]): RouteMeta | null {
    if (segments.length === 0) return { kind: 'home', description: HOME_DESCRIPTION, path: '/' };

    const [first, second] = segments;
    const appId = Object.keys(APP_ROUTES).find((id) => APP_ROUTES[id] === first);
    if (!appId || segments.length > 2) return null;

    const label = getApps().find((a) => a.appId === appId)?.label ?? first;

    if (!second) {
        const description =
            appId === 'projects'
                ? 'Proyectos de Jarol Espinoza: herramientas con IA, automatización, productividad y experimentos.'
                : appId === 'blog'
                  ? 'Artículos de Jarol Espinoza sobre QA, automatización e inteligencia artificial.'
                  : `${label} en J.OS, el escritorio interactivo de Jarol Espinoza.`;
        return { kind: 'app', appId, title: label, description, path: `/${first}` };
    }

    if (appId === 'projects') {
        const project = getProjectsEs().find((p) => p.slug === second);
        if (!project) return null;
        return {
            kind: 'project',
            appId,
            title: project.title,
            description: project.description ?? HOME_DESCRIPTION,
            path: `/${first}/${second}`,
            project,
        };
    }

    if (appId === 'blog') {
        const post = getBlogPostEs(second);
        if (!post) return null;
        return { kind: 'post', appId, title: post.title, description: post.summary, path: `/${first}/${second}`, post };
    }

    return null;
}
