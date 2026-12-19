/**
 * Compila el contenido del repositorio (content/) a JSON estático en public/content/.
 *
 * Fuentes:
 *   content/data/apps.json, content/data/topbar.json  -> iconos del escritorio y barra superior
 *   content/projects/<slug>.<idioma>.md                -> proyectos
 *   content/blog/<slug>.<idioma>.md                    -> artículos del blog
 *
 * Reglas:
 *   - Idiomas: es (por defecto), en, ja. Si falta una traducción se usa la versión en español.
 *   - Un archivo con datos inválidos se omite con una advertencia; nunca rompe el build.
 *   - Blog: se omiten los artículos con `draft: true` o con fecha futura.
 */
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'content');
const OUT = path.join(ROOT, 'public', 'content');
const LOCALES = ['es', 'en', 'ja'];
const DEFAULT_LOCALE = 'es';

const warn = (msg) => console.warn(`[content] ⚠ ${msg}`);
const writeJson = (file, data) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
};
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

/** Lee todos los `<slug>.<idioma>.md` de una carpeta. Devuelve { slug: { locale: {data, body} } } */
function readMarkdownDir(dir) {
    const result = {};
    if (!fs.existsSync(dir)) return result;
    for (const name of fs.readdirSync(dir)) {
        const m = /^(.+)\.(es|en|ja)\.md$/.exec(name);
        if (!m) {
            if (name.endsWith('.md')) warn(`${path.relative(ROOT, path.join(dir, name))}: nombre inválido, usa <slug>.<es|en|ja>.md`);
            continue;
        }
        const [, slug, locale] = m;
        try {
            const parsed = matter(fs.readFileSync(path.join(dir, name), 'utf8'));
            (result[slug] ??= {})[locale] = { data: parsed.data, body: parsed.content.trim() };
        } catch (err) {
            warn(`${name}: no se pudo leer el frontmatter (${err.message}); se omite`);
        }
    }
    return result;
}

const toIsoDate = (value) => {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
};

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// iconos del escritorio y barra superior

const apps = readJson(path.join(SRC, 'data', 'apps.json'));
const topbar = readJson(path.join(SRC, 'data', 'topbar.json'));

for (const locale of LOCALES) {
    writeJson(
        path.join(OUT, `apps.${locale}.json`),
        apps.map((a) => ({
            documentId: a.appId,
            appId: a.appId,
            label: a.labels[locale] ?? a.labels[DEFAULT_LOCALE],
            iconName: a.iconName,
            actionType: a.actionType ?? null,
            actionTarget: a.actionTarget ?? null,
            showInDock: a.showInDock ?? null,
            locale,
        })),
    );
    writeJson(
        path.join(OUT, `topbar.${locale}.json`),
        topbar.map((t) => ({
            documentId: t.id,
            label: t.labels[locale] ?? t.labels[DEFAULT_LOCALE],
            category: t.category,
            url: t.url,
            iconName: t.iconName,
            locale,
        })),
    );
}

// proyectos

const projectFiles = readMarkdownDir(path.join(SRC, 'projects'));
for (const locale of LOCALES) {
    const items = [];
    for (const [slug, versions] of Object.entries(projectFiles)) {
        const v = versions[locale] ?? versions[DEFAULT_LOCALE];
        if (!v) continue;
        if (!v.data.title) {
            warn(`projects/${slug}: falta "title"; se omite`);
            continue;
        }
        items.push({
            order: Number(v.data.order ?? 999),
            project: {
                documentId: slug,
                title: v.data.title,
                slug,
                description: v.body,
                githubUrl: v.data.githubUrl ?? undefined,
                iconName: v.data.iconName ?? undefined,
                iconColor: v.data.iconColor ?? undefined,
                coverImageUrl: v.data.cover ?? undefined,
                category: v.data.category ?? undefined,
                locale: versions[locale] ? locale : DEFAULT_LOCALE,
            },
        });
    }
    items.sort((a, b) => a.order - b.order);
    writeJson(path.join(OUT, `projects.${locale}.json`), items.map((i) => i.project));
}

// blog

const blogFiles = readMarkdownDir(path.join(SRC, 'blog'));
const today = new Date().toISOString().slice(0, 10);
let published = 0;

for (const locale of LOCALES) {
    const index = [];
    for (const [slug, versions] of Object.entries(blogFiles)) {
        const fallback = !versions[locale];
        const v = versions[locale] ?? versions[DEFAULT_LOCALE];
        if (!v) continue;

        const date = toIsoDate(v.data.date);
        if (!v.data.title || !date) {
            warn(`blog/${slug}.${versions[locale] ? locale : DEFAULT_LOCALE}: faltan "title" o "date" válidos; se omite`);
            continue;
        }
        if (v.data.draft === true || date > today) continue;

        const words = v.body.split(/\s+/).filter(Boolean).length;
        const meta = {
            slug,
            title: v.data.title,
            date,
            summary: v.data.summary ?? '',
            tags: Array.isArray(v.data.tags) ? v.data.tags.map(String) : [],
            cover: v.data.cover ?? null,
            readingMinutes: Math.max(1, Math.round(words / 200)),
            fallback,
        };
        index.push(meta);
        writeJson(path.join(OUT, 'blog', locale, `${slug}.json`), { ...meta, body: v.body });
        if (locale === DEFAULT_LOCALE) published++;
    }
    index.sort((a, b) => b.date.localeCompare(a.date));
    writeJson(path.join(OUT, 'blog', `index.${locale}.json`), index);
}

console.log(
    `[content] ${apps.length} apps, ${topbar.length} items de barra, ${Object.keys(projectFiles).length} proyectos, ${published} artículos publicados`,
);
