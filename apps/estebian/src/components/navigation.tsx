'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useLanguage } from '@/components/LanguageContext';

interface NavigationActionProps {
    href?: string;
    onClick?: () => void;
    label: string;
    action?: 'back' | 'forward';
    className?: string;
}

export function NavigationAction({
    href,
    onClick,
    label,
    action = 'back',
    className = '',
}: NavigationActionProps) {
    const { direction } = useLanguage();
    const router = useRouter();

    const isBack = action === 'back';
    const iconName = isBack
        ? (direction === 'rtl' ? 'arrow_forward' : 'arrow_back')
        : (direction === 'rtl' ? 'arrow_back' : 'arrow_forward');

    const buttonClass = `
        inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium
        bg-white/[0.04] border border-white/[0.09] hover:border-white/[0.18] hover:bg-white/[0.08]
        text-slate-300 hover:text-white transition-colors
        ${className}
    `;

    const content = (
        <>
            {isBack && <span className="material-symbols-outlined text-lg">{iconName}</span>}
            <span>{label}</span>
            {!isBack && <span className="material-symbols-outlined text-lg">{iconName}</span>}
        </>
    );

    const handleClick = (e: React.MouseEvent) => {
        if (onClick) {
            e.preventDefault();
            onClick();
            return;
        }

        if (href) {
            e.preventDefault();
            router.push(href);
            return;
        }

        if (isBack && typeof window !== 'undefined' && window.history.length > 1) {
            e.preventDefault();
            router.back();
        }
    };

    return (
        <a href={href || '#'} onClick={handleClick} className={buttonClass} style={{ cursor: 'pointer' }}>
            {content}
        </a>
    );
}

/**
 * Mobile Bottom Tab Bar (Desktop navigation now lives cleanly inside EstebianHeader)
 */
export function SubNavbar() {
    const { t } = useLanguage();
    const pathname = usePathname();

    if (
        pathname.includes('/respond/') ||
        pathname === '/' ||
        pathname.startsWith('/login') ||
        pathname.startsWith('/admin')
    ) {
        return null;
    }

    const navItems = [
        {
            path: '/',
            label: t('Home', 'الرئيسية'),
            icon: 'home',
            match: (p: string) => p === '/',
        },
        {
            path: '/surveys',
            label: t('Surveys', 'الاستبيانات'),
            icon: 'ballot',
            match: (p: string) => p.startsWith('/surveys'),
        },
        {
            path: '/scales',
            label: t('Scales', 'المقاييس'),
            icon: 'psychology',
            match: (p: string) => p.startsWith('/scales'),
        },
        {
            path: '/reports',
            label: t('Reports', 'التقارير'),
            icon: 'analytics',
            match: (p: string) => p.startsWith('/reports'),
        },
    ];

    return (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0b0f17]/95 border-t border-white/[0.08] backdrop-blur-xl pb-safe-bottom">
            <nav className="flex justify-around items-center h-16 px-2">
                {navItems.map((item) => {
                    const isActive = item.match(pathname);
                    return (
                        <Link
                            key={item.path}
                            href={item.path}
                            className={`flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-colors ${
                                isActive ? 'text-sky-400' : 'text-slate-500 hover:text-slate-300'
                            }`}
                        >
                            <span
                                className={`material-symbols-outlined text-[22px] ${
                                    isActive ? 'fill-1' : ''
                                }`}
                            >
                                {item.icon}
                            </span>
                            <span className="text-[10px] font-medium tracking-tight">
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
