'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, FileText, Loader2, Tag, SlidersHorizontal, ChevronDown, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import MarkdownView from '@/components/os/MarkdownView';
import { NAVIGATE_SUB_EVENT, reportSubpath } from '@/hooks/useUrlSync';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { setMobileBack } from '@/lib/mobileNav';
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
    const isMobile = useIsMobile();

    // filtros de la lista
    const [activeTags, setActiveTags] = useState<string[]>([]);
    const [year, setYear] = useState('');
    const [month, setMonth] = useState('');
    const [order, setOrder] = useState<'desc' | 'asc'>('desc');
    const [filtersOpen, setFiltersOpen] = useState(false);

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

    // en móvil, el botón ‹ de la barra de navegación cierra el artículo
    useEffect(() => {
        if (isMobile && slug) {
            setMobileBack('blog', { goBack: () => setSlug(null) });
            return () => setMobileBack('blog', null);
        }
        setMobileBack('blog', null);
    }, [isMobile, slug]);

    const tags = useMemo(() => {
        const set = new Set<string>();
        posts.forEach((p) => p.tags.forEach((tag) => set.add(tag)));
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [posts]);

    const years = useMemo(
        () => Array.from(new Set(posts.map((p) => p.date.slice(0, 4)))).sort((a, b) => b.localeCompare(a)),
        [posts],
    );
    const months = useMemo(
        () =>
            Array.from(new Set(posts.filter((p) => p.date.startsWith(year)).map((p) => p.date.slice(5, 7)))).sort(),
        [posts, year],
    );

    // si al cambiar de idioma ya no existe el año o el mes elegido, se limpia
    useEffect(() => {
        if (year && !years.includes(year)) setYear('');
    }, [years, year]);
    useEffect(() => {
        if (month && (!year || !months.includes(month))) setMonth('');
    }, [months, month, year]);

    const visible = useMemo(() => {
        const filtered = posts.filter(
            (p) =>
                (activeTags.length === 0 || p.tags.some((tag) => activeTags.includes(tag))) &&
                (!year || p.date.startsWith(year)) &&
                (!month || p.date.slice(5, 7) === month),
        );
        return [...filtered].sort((a, b) => (order === 'desc' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
    }, [posts, activeTags, year, month, order]);

    const activeFilterCount = activeTags.length + (year ? 1 : 0) + (month ? 1 : 0) + (order === 'asc' ? 1 : 0);
    const clearFilters = () => {
        setActiveTags([]);
        setYear('');
        setMonth('');
        setOrder('desc');
    };
    const toggleTag = (tag: string) =>
        setActiveTags((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));
    const monthName = (mm: string) =>
        new Date(2000, Number(mm) - 1, 1).toLocaleDateString(LOCALE_TAGS[language] ?? language, { month: 'long' });

    const selectClass =
        'w-full px-2 py-1.5 rounded-md border border-os-border bg-os-bg text-os-panel-text text-sm outline-none focus:border-os-accent disabled:opacity-50';
    const labelClass = 'block mb-1.5 text-[11px] uppercase tracking-wider font-semibold text-os-text/60';

    // mismos filtros en el panel lateral (escritorio) y en el panel plegable (móvil)
    const filtersPanel = (
        <div className="space-y-5">
            <div>
                <span className={labelClass}>{t('blog.tags')}</span>
                <div className="flex flex-wrap gap-1.5">
                    <button
                        onClick={() => setActiveTags([])}
                        className={`px-2.5 py-1 rounded-full border text-xs transition-colors ${activeTags.length === 0 ? 'bg-os-accent text-white border-os-accent' : 'border-os-border hover:bg-os-hover'}`}
                    >
                        {t('blog.all_tags')}
                    </button>
                    {tags.map((tag) => (
                        <button
                            key={tag}
                            onClick={() => toggleTag(tag)}
                            aria-pressed={activeTags.includes(tag)}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs transition-colors ${activeTags.includes(tag) ? 'bg-os-accent text-white border-os-accent' : 'border-os-border hover:bg-os-hover'}`}
                        >
                            <Tag size={11} />
                            {tag}
                        </button>
                    ))}
                </div>
            </div>

            <div>
                <span className={labelClass}>{t('blog.date')}</span>
                <div className="space-y-2">
                    <select aria-label={t('blog.year')} className={selectClass} value={year} onChange={(e) => setYear(e.target.value)}>
                        <option value="">{t('blog.all_years')}</option>
                        {years.map((y) => (
                            <option key={y} value={y}>{y}</option>
                        ))}
                    </select>
                    <select
                        aria-label={t('blog.month')}
                        className={selectClass}
                        value={month}
                        disabled={!year}
                        onChange={(e) => setMonth(e.target.value)}
                    >
                        <option value="">{t('blog.all_months')}</option>
                        {months.map((m) => (
                            <option key={m} value={m}>{monthName(m)}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div>
                <span className={labelClass}>{t('blog.order')}</span>
                <select
                    aria-label={t('blog.order')}
                    className={selectClass}
                    value={order}
                    onChange={(e) => setOrder(e.target.value as 'desc' | 'asc')}
                >
                    <option value="desc">{t('blog.newest')}</option>
                    <option value="asc">{t('blog.oldest')}</option>
                </select>
            </div>

            {activeFilterCount > 0 && (
                <button
                    onClick={clearFilters}
                    className="flex items-center gap-1.5 text-xs text-os-accent hover:underline"
                >
                    <X size={13} />
                    {t('blog.clear')}
                </button>
            )}
        </div>
    );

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
                <div className={`${isMobile ? 'hidden' : 'flex'} items-center gap-2 p-3 border-b border-os-border bg-os-panel/50 backdrop-blur`}>
                    <button
                        onClick={() => setSlug(null)}
                        className="flex items-center gap-1.5 text-sm px-2 py-1 rounded hover:bg-os-hover transition-colors"
                    >
                        <ArrowLeft size={16} />
                        {t('blog.back')}
                    </button>
                    <div className="font-semibold text-sm truncate">{post?.title ?? ''}</div>
                </div>

                <div className="flex-1 overflow-y-auto p-5 sm:p-8 relative">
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
            <div className="w-[230px] flex-shrink-0 border-r border-os-border bg-os-panel/60 p-4 overflow-y-auto hidden @2xl:block">
                <h3 className="font-bold mb-4 pb-2 border-b border-os-border">{t('blog.filters')}</h3>
                {filtersPanel}
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                {/* móvil: filtros en un panel plegable sobre la lista */}
                <div className="@2xl:hidden mb-4 max-w-3xl">
                    <button
                        onClick={() => setFiltersOpen((o) => !o)}
                        aria-expanded={filtersOpen}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-os-border bg-os-panel active:bg-os-hover"
                    >
                        <span className="flex items-center gap-2 font-medium">
                            <SlidersHorizontal size={16} />
                            {t('blog.filters')}
                            {activeFilterCount > 0 && (
                                <span className="px-1.5 min-w-5 h-5 inline-flex items-center justify-center rounded-full bg-os-accent text-white text-[11px] font-bold">
                                    {activeFilterCount}
                                </span>
                            )}
                        </span>
                        <ChevronDown size={16} className={`transition-transform ${filtersOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {filtersOpen && (
                        <div className="mt-2 p-4 rounded-lg border border-os-border bg-os-panel">{filtersPanel}</div>
                    )}
                </div>

                {!loading && posts.length > 0 && (
                    <p className="text-xs text-os-text/60 mb-3 max-w-3xl">
                        {visible.length === 1 ? t('blog.result_one') : t('blog.results').replace('{count}', String(visible.length))}
                    </p>
                )}

                {loading ? (
                    <div className="flex justify-center pt-16">
                        <Loader2 className="animate-spin text-os-accent w-8 h-8" />
                    </div>
                ) : visible.length === 0 ? (
                    <p className="text-center text-os-text/70 pt-16">
                        {posts.length === 0 ? t('blog.empty') : t('blog.no_results')}
                    </p>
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
