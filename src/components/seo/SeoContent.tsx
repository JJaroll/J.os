import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { APP_ROUTES } from '@/lib/routes';
import {
    SITE_URL,
    getApps,
    getBlogIndexEs,
    getProjectsEs,
    type RouteMeta,
} from '@/lib/content-server';

/**
 * Texto de cada ruta, renderizado en el servidor y oculto a la vista.
 * El escritorio se pinta en el navegador, así que sin esto el HTML inicial de cada URL
 * está vacío para los buscadores. Es el mismo contenido que muestran las ventanas.
 */
export default function SeoContent({ meta }: { meta: RouteMeta }) {
    const apps = getApps();

    return (
        <div className="sr-only">
            <nav aria-label="J.OS">
                <a href="/">J.OS</a>
                {apps.map((a) =>
                    APP_ROUTES[a.appId] ? (
                        <a key={a.appId} href={`/${APP_ROUTES[a.appId]}`}>
                            {a.label}
                        </a>
                    ) : null,
                )}
            </nav>

            {meta.kind === 'home' && (
                <section>
                    <h1>Jarol Espinoza — QA &amp; AI Engineer</h1>
                    <p>{meta.description}</p>
                </section>
            )}

            {meta.kind === 'app' && meta.appId === 'projects' && <ProjectList />}
            {meta.kind === 'app' && meta.appId === 'blog' && <PostList />}
            {meta.kind === 'app' && meta.appId !== 'projects' && meta.appId !== 'blog' && (
                <section>
                    <h1>{meta.title}</h1>
                    <p>{meta.description}</p>
                </section>
            )}

            {meta.kind === 'project' && meta.project && (
                <article>
                    <h1>{meta.project.title}</h1>
                    {meta.project.category && <p>{meta.project.category}</p>}
                    <p>{meta.project.description}</p>
                    {(meta.project.githubUrl ?? meta.project.githuburl) && (
                        <a href={meta.project.githubUrl ?? meta.project.githuburl}>GitHub</a>
                    )}
                </article>
            )}

            {meta.kind === 'post' && meta.post && (
                <article>
                    <script
                        type="application/ld+json"
                        dangerouslySetInnerHTML={{
                            __html: JSON.stringify({
                                '@context': 'https://schema.org',
                                '@type': 'BlogPosting',
                                headline: meta.post.title,
                                description: meta.post.summary,
                                datePublished: meta.post.date,
                                keywords: meta.post.tags.join(', '),
                                mainEntityOfPage: `${SITE_URL}${meta.path}`,
                                author: { '@type': 'Person', name: 'Jarol Espinoza', url: 'https://github.com/JJaroll' },
                            }).replace(/</g, '\\u003c'),
                        }}
                    />
                    <h1>{meta.post.title}</h1>
                    <time dateTime={meta.post.date}>{meta.post.date}</time>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{meta.post.body}</ReactMarkdown>
                </article>
            )}
        </div>
    );
}

function ProjectList() {
    return (
        <section>
            <h1>Proyectos</h1>
            {getProjectsEs().map((p) => (
                <article key={p.slug}>
                    <h2>
                        <a href={`/${APP_ROUTES.projects}/${p.slug}`}>{p.title}</a>
                    </h2>
                    {p.category && <p>{p.category}</p>}
                    <p>{p.description}</p>
                </article>
            ))}
        </section>
    );
}

function PostList() {
    const posts = getBlogIndexEs();
    return (
        <section>
            <h1>Blog</h1>
            {posts.length === 0 && <p>Aún no hay artículos.</p>}
            {posts.map((p) => (
                <article key={p.slug}>
                    <h2>
                        <a href={`/${APP_ROUTES.blog}/${p.slug}`}>{p.title}</a>
                    </h2>
                    <time dateTime={p.date}>{p.date}</time>
                    <p>{p.summary}</p>
                </article>
            ))}
        </section>
    );
}
