import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import OSRoot from '@/components/os/OSRoot';
import SeoContent from '@/components/seo/SeoContent';
import { getRouteMeta, listRoutes } from '@/lib/content-server';

// Solo existen las rutas conocidas (inicio, apps, proyectos y artículos); el resto da 404.
export const dynamicParams = false;

export function generateStaticParams() {
    return listRoutes().map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug = [] } = await params;
    const meta = getRouteMeta(slug);
    if (!meta) return {};

    const robots = process.env.NOINDEX ? { index: false, follow: false } : undefined;
    if (meta.kind === 'home') return { alternates: { canonical: '/' }, robots };

    return {
        title: meta.title,
        description: meta.description,
        alternates: { canonical: meta.path },
        robots,
        openGraph: {
            url: meta.path,
            title: meta.title,
            description: meta.description,
            type: meta.kind === 'post' ? 'article' : 'website',
            ...(meta.post ? { publishedTime: meta.post.date } : {}),
        },
    };
}

export default async function Page({ params }: Props) {
    const { slug = [] } = await params;
    const meta = getRouteMeta(slug);
    if (!meta) notFound();

    return (
        <>
            <OSRoot />
            <SeoContent meta={meta} />
        </>
    );
}
