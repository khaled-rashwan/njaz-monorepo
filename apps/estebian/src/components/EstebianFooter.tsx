'use client';

import { useLanguage } from '@/components/LanguageContext';

export function EstebianFooter() {
    const { t, direction } = useLanguage();

    return (
        <footer
            className="border-t border-white/[0.07] bg-[#0b0f17]/80 py-6 px-4 sm:px-6 mt-auto"
            dir={direction}
        >
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                    <img
                        src="/icons/icon-192.png"
                        alt="Estebian"
                        className="w-4 h-4 rounded opacity-80"
                    />
                    <span className="text-slate-400 font-medium">
                        {t('Estebian', 'استبيان')}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span>{t('Part of the Njaz Research Platform', 'إحدى منصات إنجاز للبحث العلمي')}</span>
                </div>

                <div className="flex items-center gap-4">
                    <a
                        href="https://www.njaz.org/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-slate-300 transition-colors"
                    >
                        {t('Privacy Policy', 'سياسة الخصوصية')}
                    </a>
                    <a
                        href="https://www.njaz.org"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-slate-300 transition-colors"
                    >
                        {t('Njaz.org', 'منصة إنجاز')}
                    </a>
                </div>
            </div>
        </footer>
    );
}
