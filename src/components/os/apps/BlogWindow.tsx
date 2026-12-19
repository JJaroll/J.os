'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, FileText, Loader2, Tag } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import MarkdownView from '@/components/os/MarkdownView';
import { NAVIGATE_SUB_EVENT, reportSubpath } from '@/hooks/useUrlSync';
import {
    getBlogIndex,
    getBlogPost,
    type BlogPost,
    type BlogPostMeta,
} from '@/services/content';

const LOCALE_TAGS: Record<string, string> = { es: 'es-CL', en: 'en-US', ja: 'ja-JP' };

export default function BlogWindow({ initialSlug }: { initialSlug?: string }) {
    const { t, language } = useLanguage();

    const [posts, setPosts] = useState<BlogPostMeta[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTag, setActiveTag] = useState<string | null>(null);

    const [slug, setSlug] = useState<string | null>(initialSlug ?? null);
    const [post, setPost] = useState<BlogPost | null>(null);
    const [postLoading, setPostLoading] = useState(false);
    const [postError, setPostError] = useState(false);

    // la URL (/blog/<slug>) sigue al artículo abierto, y atrás/adelante lo cambian
    useEffect(() => {
        reportSubpath('blog', slug, post?.title);
    }, [slug, post]);

    useEffect(() => {
        const onNavigate = (e: Event) => {
            const { appId, sub } = (e as CustomEvent<{ appId: string; sub: string | null }>).detail;
            if (appId === 'blog') setSlug(sub);
        };
        window.addEventListener(NAVIGATE_SUB_EVENT, onNavigate);
        return () => window.removeEventListener(NAVIGATE_SUB_EVENT, onNavigate);
    }, []);

    // lista de artículos en el idioma actual
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        getBlogIndex(language).then((data) => {
            if (cancelled) return;
            setPosts(data);
            setLoading(false);
        });
        return () => { cancelled = true; };
    }, [language]);

    // artículo abierto
    useEffect(() => {
        if (!slug) {
            setPost(null);
            return;
        }
        let cancelled = false;
        setPostLoading(true);
        setPostError(false);
        getBlogPost(language, slug).then((data) => {
            if (cancelled) return;
            setPost(data);
            setPostError(!data);
            setPostLoading(false);
        });
        return () => { cancelled = true; };
    }, [slug, language]);

    const tags = useMemo(() => {
        const set = new Set<string>();
        posts.forEach((p) => p.tags.forEach((tag) => set.add(tag)));
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [posts]);

    const visible = activeTag ? posts.filter((p) => p.tags.includes(activeTag)) : posts;

    const formatDate = (iso: string) =>
        new Date(`${iso}T00:00:00`).toLocaleDateString(LOCALE_TAGS[language] ?? language, {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });

    // vista de artículo
    if (slug) {
        return (
            <div className="flex flex-col w-full h-full bg-os-panel text-os-panel-text overflow-hidden">
                <div className="flex items-center gap-2 p-3 border-b border-os-border bg-os-panel/50 backdrop-blur">
                    <button
                        onClick={() => setSlug(null)}
                        className="flex items-center gap-1.5 text-sm px-2 py-1 rounded hover:bg-os-hover transition-colors"
                    >
                        <ArrowLeft size={16} />
                        {t('blog.back')}
                    </button>
                    <div className="font-semibold text-sm truncate">{post?.title ?? ''}</div>
                </div>

                <div className="flex-1 overflow-y-auto p-8 relative">
                    {postLoading ? (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <Loader2 className="animate-spin text-os-accent w-8 h-8" />
                        </div>
                    ) : postError || !post ? (
                        <p className="text-center text-os-text/70">{t('blog.loading_error')}</p>
                    ) : (
                        <article className="max-w-3xl mx-auto pb-12">
                            <h1 className="text-4xl font-bold mb-3 text-os-panel-text">{post.title}</h1>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-os-text/60 mb-6">
                                <span>{formatDate(post.date)}</span>
                                <span>· {post.readingMinutes} {t('blog.min_read')}</span>
                                {post.tags.map((tag) => (
                                    <span key={tag} className="px-2 py-0.5 rounded-full border border-os-border">{tag}</span>
                                ))}
                            </div>
                            {post.fallback && (
                                <p className="mb-6 text-xs px-3 py-2 rounded border border-os-border bg-os-accent/5 text-os-text/80">
                                    {t('blog.fallback_notice')}
                                </p>
                            )}
                            {post.cover && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={post.cover} alt="" className="rounded-lg border border-os-border max-w-full h-auto mb-6" />
                            )}
                            <MarkdownView content={post.body} />
                        </article>
                    )}
                </div>
            </div>
        );
    }

    // lista
    return (
        <div className="flex w-full h-full bg-os-bg text-os-panel-text font-sans text-sm select-none overflow-hidden @container">
            <div className="w-[200px] flex-shrink-0 border-r border-os-border bg-os-panel/60 p-4 overflow-y-auto hidden @2xl:block">
                <h3 className="font-bold mb-3 pb-2 border-b border-os-border">{t('blog.sidebar_title')}</h3>
                <ul className="space-y-1">
                    <li>
                        <button
                            onClick={() => setActiveTag(null)}
                            className={`w-full text-left px-2 py-1 rounded transition-colors ${activeTag === null ? 'bg-os-accent/15 text-os-accent' : 'hover:bg-os-hover'}`}
                        >
                            {t('blog.all_tags')}
                        </button>
                    </li>
                    {tags.map((tag) => (
                        <li key={tag}>
                            <button
                                onClick={() => setActiveTag(tag)}
                                className={`w-full flex items-center gap-1.5 text-left px-2 py-1 rounded transition-colors ${activeTag === tag ? 'bg-os-accent/15 text-os-accent' : 'hover:bg-os-hover'}`}
                            >
                                <Tag size={12} />
                                {tag}
                            </button>
                        </li>
                    ))}
                </ul>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
                {loading ? (
                    <div className="flex justify-center pt-16">
                        <Loader2 className="animate-spin text-os-accent w-8 h-8" />
                    </div>
                ) : visible.length === 0 ? (
                    <p className="text-center text-os-text/70 pt-16">{t('blog.empty')}</p>
                ) : (
                    <ul className="space-y-3 max-w-3xl">
                        {visible.map((p) => (
                            <li key={p.slug}>
                                <button
                                    onClick={() => setSlug(p.slug)}
                                    className="w-full text-left flex gap-4 p-4 rounded-lg border border-os-border bg-os-panel hover:bg-os-hover transition-colors"
                                >
                                    <FileText size={32} className="flex-shrink-0 text-os-accent mt-0.5" />
                                    <div className="min-w-0">
                                        <div className="font-semibold text-base text-os-panel-text">{p.title}</div>
                                        <div className="text-xs text-os-text/60 mb-1">
                                            {formatDate(p.date)} · {p.readingMinutes} {t('blog.min_read')}
                                        </div>
                                        {p.summary && <p className="text-os-text/80 leading-snug">{p.summary}</p>}
                                    </div>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
