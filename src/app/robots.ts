import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
    // Los espejos de prueba definen NOINDEX=true para que no se indexen.
    if (process.env.NOINDEX) {
        return { rules: { userAgent: '*', disallow: '/' } }
    }
    return {
        rules: {
            userAgent: '*',
            allow: '/',
            disallow: ['/admin', '/api/'],
        },
        sitemap: 'https://www.jjaroll.dev/sitemap.xml',
    }
}
