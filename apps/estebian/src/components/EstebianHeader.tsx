'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getCurrentUser, signOut, fetchAuthSession } from 'aws-amplify/auth';
import { getCurrentUrl, getDashboardUrl } from '@njaz/shared-auth';
import { useLanguage, LanguageSwitcher } from '@/components/LanguageContext';

interface HeaderUser {
    username: string;
    email?: string;
    isAdmin?: boolean;
}

const NJAZ_SUITE_LINKS = [
    { id: 'estebian', nameEn: 'Estebian', nameAr: 'استبيان', descEn: 'Psychometric Surveys', descAr: 'الاستبيانات والمقاييس', href: 'https://www.estebian.njaz.org' },
    { id: 'scholar', nameEn: 'Njaz Scholar', nameAr: 'إنجاز سكولار', descEn: 'Academic Writing', descAr: 'الكتابة الأكاديمية', href: 'https://www.scholar.njaz.org' },
    { id: 'dashboard', nameEn: 'Njaz Hub', nameAr: 'بوابة إنجاز', descEn: 'All Njaz Apps', descAr: 'جميع تطبيقات إنجاز', href: 'https://www.dashboard.njaz.org' },
];

export function EstebianHeader() {
    const { t, direction } = useLanguage();
    const pathname = usePathname();
    const [user, setUser] = useState<HeaderUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [appsMenuOpen, setAppsMenuOpen] = useState(false);

    const userMenuRef = useRef<HTMLDivElement>(null);
    const appsMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let mounted = true;
        async function loadUser() {
            try {
                const currentUser = await getCurrentUser();
                const session = await fetchAuthSession();
                const groups = (session.tokens?.accessToken?.payload['cognito:groups'] as string[]) || [];
                const isAdmin =
                    groups.includes('admins') ||
                    groups.includes('devplatform-access') ||
                    groups.includes('engineers');

                if (mounted) {
                    setUser({
                        username: currentUser.username,
                        email: currentUser.signInDetails?.loginId,
                        isAdmin,
                    });
                }
            } catch {
                if (mounted) setUser(null);
            } finally {
                if (mounted) setIsLoading(false);
            }
        }
        loadUser();
        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        function handleOutsideClick(e: MouseEvent) {
            if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
                setUserMenuOpen(false);
            }
            if (appsMenuRef.current && !appsMenuRef.current.contains(e.target as Node)) {
                setAppsMenuOpen(false);
            }
        }
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, []);

    async function handleSignOut() {
        try {
            await signOut();
            setUser(null);
            setUserMenuOpen(false);
            window.location.href = '/';
        } catch (err) {
            console.error('Error signing out:', err);
        }
    }

    const currentUrl = getCurrentUrl();
    const dashboardUrl = getDashboardUrl(currentUrl);
    const signInHref = `/login${currentUrl ? `?redirect_url=${encodeURIComponent(currentUrl)}` : ''}`;

    const navItems = [
        { href: '/surveys', label: t('Surveys', 'الاستبيانات'), match: (p: string) => p.startsWith('/surveys') },
        { href: '/scales', label: t('Scale Library', 'مكتبة المقاييس'), match: (p: string) => p.startsWith('/scales') },
        { href: '/reports', label: t('Reports', 'التقارير'), match: (p: string) => p.startsWith('/reports') },
    ];

    const displayLabel = user?.email || user?.username || '';
    const initial = (displayLabel[0] || 'U').toUpperCase();

    return (
        <header
            className="fixed top-0 left-0 right-0 z-[100] h-16 bg-[#0b0f17]/85 backdrop-blur-xl border-b border-white/[0.08]"
            dir={direction}
        >
            <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
                {/* Brand + Primary Navigation */}
                <div className="flex items-center gap-6 min-w-0">
                    <Link href="/" className="flex items-center gap-2.5 group shrink-0">
                        <img
                            src="/icons/icon-192.png"
                            alt="Estebian"
                            className="w-8 h-8 rounded-lg border border-white/10 shadow-sm"
                        />
                        <div className="flex flex-col">
                            <span className="text-[15px] font-bold text-white tracking-tight leading-none">
                                {t('Estebian', 'استبيان')}
                            </span>
                            <span className="hidden sm:block text-[10px] text-slate-400 leading-tight mt-0.5">
                                {t('Psychometric Research', 'البحث والمقاييس')}
                            </span>
                        </div>
                    </Link>

                    {/* Unified Desktop Inline Navigation (signed-in researchers) */}
                    {user && (
                        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
                            {navItems.map((item) => {
                                const isActive = item.match(pathname);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                                            isActive
                                                ? 'bg-white/[0.09] text-white'
                                                : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                                        }`}
                                    >
                                        {item.label}
                                    </Link>
                                );
                            })}
                            {user.isAdmin && (
                                <Link
                                    href="/admin"
                                    className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                                        pathname.startsWith('/admin')
                                            ? 'bg-sky-500/15 text-sky-300'
                                            : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                                    }`}
                                >
                                    {t('Admin', 'الإدارة')}
                                </Link>
                            )}
                        </nav>
                    )}
                </div>

                {/* Right / End Controls */}
                <div className="flex items-center gap-2 shrink-0">
                    <LanguageSwitcher className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] text-slate-200 transition-colors" />

                    {/* Njaz Apps Switcher */}
                    <div className="relative" ref={appsMenuRef}>
                        <button
                            type="button"
                            onClick={() => {
                                setAppsMenuOpen((v) => !v);
                                setUserMenuOpen(false);
                            }}
                            aria-label={t('Njaz Apps', 'تطبيقات إنجاز')}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-slate-300 hover:text-white transition-colors"
                        >
                            <span className="material-symbols-outlined text-[16px]">apps</span>
                            <span className="hidden sm:inline">{t('Apps', 'التطبيقات')}</span>
                        </button>

                        {appsMenuOpen && (
                            <div className="absolute end-0 mt-2 w-60 rounded-xl bg-[#111827] border border-white/[0.1] shadow-2xl shadow-black/50 p-1.5 z-50">
                                <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-400 border-b border-white/[0.06] mb-1">
                                    {t('Njaz Platform', 'منصة إنجاز')}
                                </div>
                                {NJAZ_SUITE_LINKS.map((app) => (
                                    <a
                                        key={app.id}
                                        href={app.href}
                                        target={app.id === 'estebian' ? undefined : '_blank'}
                                        rel={app.id === 'estebian' ? undefined : 'noopener noreferrer'}
                                        onClick={() => setAppsMenuOpen(false)}
                                        className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors ${
                                            app.id === 'estebian'
                                                ? 'bg-sky-500/10 text-sky-300'
                                                : 'text-slate-200 hover:bg-white/[0.06]'
                                        }`}
                                    >
                                        <div>
                                            <div className="font-semibold">{t(app.nameEn, app.nameAr)}</div>
                                            <div className="text-[11px] text-slate-400">{t(app.descEn, app.descAr)}</div>
                                        </div>
                                        {app.id === 'estebian' && (
                                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">
                                                {t('Current', 'الحالي')}
                                            </span>
                                        )}
                                    </a>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Account Control */}
                    {isLoading ? (
                        <div className="w-8 h-8 rounded-full bg-white/[0.06] animate-pulse" />
                    ) : user ? (
                        <div className="relative" ref={userMenuRef}>
                            <button
                                type="button"
                                onClick={() => {
                                    setUserMenuOpen((v) => !v);
                                    setAppsMenuOpen(false);
                                }}
                                className="inline-flex items-center gap-2 ps-1.5 pe-2.5 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] transition-colors"
                            >
                                <span className="w-6 h-6 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-bold flex items-center justify-center shrink-0">
                                    {initial}
                                </span>
                                <span className="hidden sm:inline text-xs font-medium text-slate-200 max-w-[130px] truncate" dir="ltr">
                                    {displayLabel}
                                </span>
                            </button>

                            {userMenuOpen && (
                                <div className="absolute end-0 mt-2 w-56 rounded-xl bg-[#111827] border border-white/[0.1] shadow-2xl shadow-black/50 p-1.5 z-50">
                                    <div className="px-3 py-2 border-b border-white/[0.06] mb-1">
                                        <p className="text-xs font-medium text-white truncate" dir="ltr">
                                            {displayLabel}
                                        </p>
                                        <p className="text-[11px] text-slate-400 mt-0.5">
                                            {user.isAdmin
                                                ? t('Administrator', 'مسؤول النظام')
                                                : t('Researcher Account', 'حساب باحث')}
                                        </p>
                                    </div>

                                    {user.isAdmin && (
                                        <Link
                                            href="/admin"
                                            onClick={() => setUserMenuOpen(false)}
                                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/[0.06] transition-colors"
                                        >
                                            <span className="material-symbols-outlined text-base text-sky-400">admin_panel_settings</span>
                                            <span>{t('Admin Control Center', 'مركز تحكم الإدارة')}</span>
                                        </Link>
                                    )}

                                    <a
                                        href={dashboardUrl}
                                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/[0.06] transition-colors"
                                    >
                                        <span className="material-symbols-outlined text-base text-slate-400">dashboard</span>
                                        <span>{t('Njaz Dashboard', 'بوابة إنجاز')}</span>
                                    </a>

                                    <div className="my-1 border-t border-white/[0.06]" />

                                    <button
                                        type="button"
                                        onClick={handleSignOut}
                                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-rose-300 hover:bg-rose-500/10 transition-colors"
                                    >
                                        <span className="material-symbols-outlined text-base">logout</span>
                                        <span>{t('Sign Out', 'تسجيل الخروج')}</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <Link
                            href={signInHref}
                            className="inline-flex items-center px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors"
                        >
                            {t('Sign In', 'تسجيل الدخول')}
                        </Link>
                    )}
                </div>
            </div>
        </header>
    );
}
