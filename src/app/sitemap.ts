import { MetadataRoute } from 'next'
import { APP_ROUTES } from '@/lib/routes'
import { SITE_URL, getBlogIndexEs, getProjectsEs } from '@/lib/content-server'

export default function sitemap(): MetadataRoute.Sitemap {
    const now = new Date()
    const entry = (
        path: string,
        priority: number,
        changeFrequency: 'monthly' | 'weekly' | 'yearly',
        lastModified: Date = now,
    ) => ({ url: `${SITE_URL}${path}`, lastModified, changeFrequency, priority })

    return [
        entry('', 1, 'monthly'),
        entry(`/${APP_ROUTES.projects}`, 0.9, 'monthly'),
        entry(`/${APP_ROUTES.blog}`, 0.9, 'weekly'),
        ...getProjectsEs().map((p) => entry(`/${APP_ROUTES.projects}/${p.slug}`, 0.7, 'monthly')),
        ...getBlogIndexEs().map((p) => entry(`/${APP_ROUTES.blog}/${p.slug}`, 0.8, 'monthly', new Date(`${p.date}T00:00:00`))),
        ...['readme', 'contact', 'gallery', 'music', 'games'].map((id) =>
            entry(`/${APP_ROUTES[id]}`, 0.5, 'yearly'),
        ),
    ]
}
