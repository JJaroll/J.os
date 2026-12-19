'use client';

import React, { useEffect, useState } from 'react';
import MarkdownView from '@/components/os/MarkdownView';
import { Loader2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function ReadmeViewerApp() {
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(true);
    const { t, language } = useLanguage();

    const fileUrl = language === 'en' ? '/J.OS_en.md' : language === 'ja' ? '/J.OS_ja.md' : '/J.OS.md';

    useEffect(() => {
        setLoading(true);
        fetch(fileUrl)
            .then(res => res.text())
            .then(text => {
                setContent(text);
                setLoading(false);
            })
            .catch(() => {
                setContent(`# ${t('readme_viewer.error_title')}\n${t('readme_viewer.error_loading')}`);
                setLoading(false);
            });
    }, [fileUrl]);

    return (
        <div className="flex flex-col w-full h-full bg-os-panel text-os-panel-text overflow-hidden">
            <div className="flex items-center justify-between p-3 border-b border-os-border bg-os-panel/50 backdrop-blur">
                <div className="font-semibold text-sm pl-2">J.OS.md</div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 relative">
                {loading ? (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Loader2 className="animate-spin text-os-accent w-8 h-8" />
                    </div>
                ) : (
                    <div className="max-w-3xl mx-auto pb-12">
                        <MarkdownView content={content} />
                    </div>
                )}
            </div>
        </div>
    );
}
