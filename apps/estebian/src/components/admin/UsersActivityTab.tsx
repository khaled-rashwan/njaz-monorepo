'use client';

import { Fragment, useMemo, useState } from 'react';
import { UserEstebianActivityProfile } from '@/lib/admin-analytics';

export type UserActivityFilter =
    | 'all'
    | 'estebian_active'
    | 'has_scales'
    | 'has_surveys'
    | 'has_reports'
    | 'no_estebian_activity';

export type UserSortMode = 'most_active' | 'recent_activity' | 'newest_joined';

interface UsersActivityTabProps {
    profiles: UserEstebianActivityProfile[];
    usersError: string | null;
    language: 'ar' | 'en';
    t: (en: string, ar: string) => string;
    onToggleEstebianGroup: (username: string, currentlyHasGroup: boolean) => Promise<void>;
    onDownloadReport: (s3Key: string) => void;
    togglingUsername: string | null;
}

export function UsersActivityTab({
    profiles,
    usersError,
    language,
    t,
    onToggleEstebianGroup,
    onDownloadReport,
    togglingUsername,
}: UsersActivityTabProps) {
    const [filter, setFilter] = useState<UserActivityFilter>('all');
    const [sortBy, setSortBy] = useState<UserSortMode>('most_active');
    const [search, setSearch] = useState('');
    const [expandedUserId, setExpandedUserId] = useState<string | null>(null);

    const summary = useMemo(() => {
        const total = profiles.length;
        const estebianActive = profiles.filter((p) => p.counts.totalArtifacts > 0).length;
        const withScales = profiles.filter((p) => p.counts.scales > 0).length;
        const withSurveys = profiles.filter((p) => p.counts.surveys > 0).length;
        const withReports = profiles.filter((p) => p.counts.reports > 0).length;
        const inactive = total - estebianActive;
        const otherAppsOnly = profiles.filter((p) => p.segment === 'other_njaz_apps').length;
        const adoptionPct = total > 0 ? Math.round((estebianActive / total) * 100) : 0;

        return {
            total,
            estebianActive,
            withScales,
            withSurveys,
            withReports,
            inactive,
            otherAppsOnly,
            adoptionPct,
        };
    }, [profiles]);

    const filteredProfiles = useMemo(() => {
        const q = search.trim().toLowerCase();

        const list = profiles.filter((p) => {
            if (filter === 'estebian_active' && p.counts.totalArtifacts === 0) return false;
            if (filter === 'has_scales' && p.counts.scales === 0) return false;
            if (filter === 'has_surveys' && p.counts.surveys === 0) return false;
            if (filter === 'has_reports' && p.counts.reports === 0) return false;
            if (filter === 'no_estebian_activity' && p.counts.totalArtifacts > 0) return false;

            if (q) {
                const haystack = [
                    p.user.email,
                    p.user.username,
                    p.user.id,
                    ...p.appTags,
                    ...p.user.groups,
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(q)) return false;
            }

            return true;
        });

        list.sort((a, b) => {
            if (sortBy === 'most_active') {
                const scoreA =
                    a.counts.surveys * 3 +
                    a.counts.reports * 4 +
                    a.counts.scales * 2 +
                    Math.min(a.counts.responsesCollected, 50) * 0.1;
                const scoreB =
                    b.counts.surveys * 3 +
                    b.counts.reports * 4 +
                    b.counts.scales * 2 +
                    Math.min(b.counts.responsesCollected, 50) * 0.1;
                if (scoreB !== scoreA) return scoreB - scoreA;
                return (b.user.createdAt || '').localeCompare(a.user.createdAt || '');
            }

            if (sortBy === 'recent_activity') {
                if (a.lastActivityAt && !b.lastActivityAt) return -1;
                if (!a.lastActivityAt && b.lastActivityAt) return 1;
                if (a.lastActivityAt && b.lastActivityAt && b.lastActivityAt !== a.lastActivityAt) {
                    return b.lastActivityAt.localeCompare(a.lastActivityAt);
                }
                return (b.user.createdAt || '').localeCompare(a.user.createdAt || '');
            }

            return (b.user.createdAt || '').localeCompare(a.user.createdAt || '');
        });

        return list;
    }, [profiles, filter, sortBy, search]);

    const filterChips: {
        id: UserActivityFilter;
        label: string;
        count: number;
        accent: string;
    }[] = [
        {
            id: 'all',
            label: t('All Njaz Users', 'كل مستخدمي إنجاز'),
            count: summary.total,
            accent: 'cyan',
        },
        {
            id: 'estebian_active',
            label: t('Estebian Active', 'نشط في استبيان'),
            count: summary.estebianActive,
            accent: 'emerald',
        },
        {
            id: 'has_scales',
            label: t('Scales Activity', 'نشاط المقاييس'),
            count: summary.withScales,
            accent: 'purple',
        },
        {
            id: 'has_surveys',
            label: t('Surveys Activity', 'نشاط الاستبيانات'),
            count: summary.withSurveys,
            accent: 'cyan',
        },
        {
            id: 'has_reports',
            label: t('Reports Activity', 'نشاط التقارير'),
            count: summary.withReports,
            accent: 'amber',
        },
        {
            id: 'no_estebian_activity',
            label: t('Other Apps / No Activity', 'تطبيقات أخرى / بدون نشاط'),
            count: summary.inactive,
            accent: 'slate',
        },
    ];

    const formatDate = (iso?: string | null) => {
        if (!iso) return '—';
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '—';
        return d.toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    };

    if (usersError) {
        return (
            <div className="space-y-4">
                <h2 className="text-xl font-bold text-white border-b border-slate-700/50 pb-3 flex items-center gap-2">
                    <span>👤</span> {t('Platform Users & Estebian Activity', 'مستخدمو المنصة ونشاط استبيان')}
                </h2>
                <div className="p-5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm space-y-2">
                    <p className="font-bold">
                        {t(
                            'Unable to load Cognito User Pool directory',
                            'تعذّر تحميل دليل مستخدمي Cognito'
                        )}
                    </p>
                    <p className="text-xs text-amber-300/90 font-mono break-all">{usersError}</p>
                    <p className="text-xs text-slate-300">
                        {t(
                            'Listing platform users requires your account to belong to the Cognito "admins" group.',
                            'يتطلب عرض قائمة مستخدمي المنصة أن يكون حسابك ضمن مجموعة "admins" في Cognito.'
                        )}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            {/* Section Title */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
                <div>
                    <h2 className="text-lg font-semibold text-white tracking-tight">
                        {t('Platform Users & Estebian Activity', 'مستخدمو المنصة ونشاط استبيان')}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                        {t(
                            'Differentiate active Estebian researchers from users of other Njaz apps across scales, surveys, and reports.',
                            'ميّز الباحثين النشطين في استبيان عن مستخدمي تطبيقات إنجاز الأخرى حسب نشاط المقاييس والاستبيانات والتقارير.'
                        )}
                    </p>
                </div>
            </div>

            {/* Unified Apple-Style Segment Summary Bar */}
            <div className="rounded-xl bg-[#0b0f17]/75 border border-white/[0.08] overflow-hidden">
                <div className="grid grid-cols-2 xl:grid-cols-4 divide-y xl:divide-y-0 xl:divide-x rtl:divide-x-reverse divide-white/[0.07]">
                    <div className="p-4">
                        <p className="text-[11px] text-slate-400">{t('Total Njaz Accounts', 'إجمالي حسابات إنجاز')}</p>
                        <p className="text-2xl font-bold text-white mt-1 tabular-nums">{summary.total}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                            {t('Shared Cognito User Pool', 'مجمع مستخدمي المنصة المشترك')}
                        </p>
                    </div>

                    <div className="p-4">
                        <div className="flex items-center justify-between">
                            <p className="text-[11px] text-slate-400">
                                {t('Estebian Active', 'نشطون في استبيان')}
                            </p>
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 tabular-nums">
                                {summary.adoptionPct}%
                            </span>
                        </div>
                        <p className="text-2xl font-bold text-emerald-400 mt-1 tabular-nums">
                            {summary.estebianActive}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                            {t('Created scales, surveys, or reports', 'أنشأوا مقاييس أو استبيانات أو تقارير')}
                        </p>
                    </div>

                    <div className="p-4">
                        <p className="text-[11px] text-slate-400">
                            {t('Survey & Report Creators', 'منشئو الاستبيانات والتقارير')}
                        </p>
                        <div className="flex items-baseline gap-2 mt-1">
                            <span className="text-2xl font-bold text-sky-400 tabular-nums">
                                {summary.withSurveys}
                            </span>
                            <span className="text-xs text-slate-400">
                                {t('surveys', 'استبيانات')} ·{' '}
                                <strong className="text-amber-300">{summary.withReports}</strong>{' '}
                                {t('reports', 'تقارير')}
                            </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                            {t(`${summary.withScales} users authored scales`, `${summary.withScales} مستخدم أنشأ مقاييس`)}
                        </p>
                    </div>

                    <div className="p-4">
                        <p className="text-[11px] text-slate-400">
                            {t('Other Apps / No Activity', 'تطبيقات أخرى / بلا نشاط')}
                        </p>
                        <p className="text-2xl font-bold text-slate-300 mt-1 tabular-nums">
                            {summary.inactive}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                            {t(
                                `${summary.otherAppsOnly} assigned to other Njaz apps`,
                                `${summary.otherAppsOnly} مخصصون لتطبيقات إنجاز الأخرى`
                            )}
                        </p>
                    </div>
                </div>
            </div>

            {/* Activity Filter Bar */}
            <div className="space-y-3 bg-[#0b0f17]/60 p-3.5 rounded-xl border border-white/[0.07]">
                <div className="flex flex-wrap gap-1.5">
                    {filterChips.map((chip) => {
                        const isActive = filter === chip.id;
                        return (
                            <button
                                key={chip.id}
                                type="button"
                                onClick={() => setFilter(chip.id)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                                    isActive
                                        ? 'bg-white/[0.12] border-white/[0.2] text-white'
                                        : 'bg-transparent border-white/[0.07] text-slate-400 hover:border-white/[0.15] hover:text-slate-200'
                                }`}
                            >
                                <span>{chip.label}</span>
                                <span
                                    className={`px-1.5 py-0.5 rounded text-[11px] tabular-nums ${
                                        isActive
                                            ? 'bg-white/[0.14] text-white'
                                            : 'bg-white/[0.05] text-slate-400'
                                    }`}
                                >
                                    {chip.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Search + Sort Bar */}
                <div className="flex flex-col sm:flex-row gap-2.5 pt-0.5">
                    <div className="relative flex-1">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t(
                                'Search by email, user ID, or app group (e.g. Scholar, Dev)...',
                                'ابحث بالبريد الإلكتروني أو المعرف أو التطبيق (مثل Scholar أو Dev)...'
                            )}
                            className="w-full bg-[#111827] border border-white/[0.09] rounded-lg px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400/60"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                className="absolute top-1/2 -translate-y-1/2 end-2.5 text-slate-400 hover:text-white text-xs px-1.5 py-0.5 rounded bg-white/[0.08]"
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <label className="text-xs text-slate-400 whitespace-nowrap">
                            {t('Sort:', 'ترتيب:')}
                        </label>
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as UserSortMode)}
                            className="bg-[#111827] border border-white/[0.09] text-white rounded-lg px-3 py-2 text-xs font-medium focus:border-sky-400/60 focus:outline-none"
                        >
                            <option value="most_active">
                                {t('Most Active in Estebian', 'الأكثر نشاطاً في استبيان')}
                            </option>
                            <option value="recent_activity">
                                {t('Latest Estebian Activity', 'الأحدث نشاطاً في استبيان')}
                            </option>
                            <option value="newest_joined">
                                {t('Newest Joined', 'الأحدث تسجيلاً')}
                            </option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Users Table */}
            {filteredProfiles.length === 0 ? (
                <div className="text-center py-12 text-slate-400 bg-[#0b0f17]/40 rounded-xl border border-white/[0.07]">
                    <p className="font-medium text-sm">
                        {t('No users match the selected activity filter.', 'لا يوجد مستخدمون يطابقون فلتر النشاط المحدد.')}
                    </p>
                    {filter !== 'all' && (
                        <button
                            type="button"
                            onClick={() => {
                                setFilter('all');
                                setSearch('');
                            }}
                            className="mt-3 text-xs text-sky-400 hover:text-sky-300 underline"
                        >
                            {t('Reset filters', 'إعادة ضبط الفلاتر')}
                        </button>
                    )}
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0b0f17]/45">
                    <table className="w-full text-sm text-slate-300">
                        <thead>
                            <tr className="bg-white/[0.025] border-b border-white/[0.08] text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                                <th className="py-3 px-4 text-start">{t('User', 'المستخدم')}</th>
                                <th className="py-3 px-4 text-start">{t('Njaz Classification', 'التصنيف في إنجاز')}</th>
                                <th className="py-3 px-4 text-start">
                                    {t('Estebian Activity', 'نشاط استبيان')}
                                </th>
                                <th className="py-3 px-4 text-start">{t('Last Activity', 'آخر نشاط')}</th>
                                <th className="py-3 px-4 text-center">{t('Details', 'التفاصيل')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                            {filteredProfiles.map((profile) => {
                                const { user, counts, segment, appTags, hasEstebianGroup, isAdmin } = profile;
                                const isActive = counts.totalArtifacts > 0;
                                const isExpanded = expandedUserId === user.id;
                                const initial = (user.email || user.username || '?')
                                    .charAt(0)
                                    .toUpperCase();

                                return (
                                    <Fragment key={user.id}>
                                        <tr
                                            className={`transition-colors even:bg-white/[0.015] ${
                                                isExpanded
                                                    ? 'bg-sky-500/[0.06]'
                                                    : 'hover:bg-white/[0.03]'
                                            }`}
                                        >
                                            {/* 1. User Identity */}
                                            <td className="py-4 px-4">
                                                <div className="flex items-center gap-3">
                                                    <div
                                                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border ${
                                                            isActive
                                                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                                                : 'bg-slate-800/80 border-slate-700 text-slate-400'
                                                        }`}
                                                    >
                                                        {initial}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div
                                                            className="font-semibold text-white truncate max-w-[220px]"
                                                            title={user.email || user.username}
                                                        >
                                                            {user.email || user.username}
                                                        </div>
                                                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                                                            <span>
                                                                {t('Joined', 'انضم')}: {formatDate(user.createdAt)}
                                                            </span>
                                                            {!user.enabled && (
                                                                <span className="text-rose-400 font-semibold">
                                                                    ({t('Disabled', 'معطل')})
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* 2. Platform Segment & App Groups */}
                                            <td className="py-4 px-4">
                                                <div className="flex flex-col items-start gap-1.5">
                                                    {segment === 'estebian_active' ? (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                                            {t('Estebian Active', 'نشط في استبيان')}
                                                        </span>
                                                    ) : segment === 'other_njaz_apps' ? (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/15 text-purple-300 border border-purple-500/30">
                                                            {t('Other Njaz Apps', 'تطبيقات إنجاز أخرى')}
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-400 border border-slate-700">
                                                            {t('No Estebian Activity', 'بدون نشاط في استبيان')}
                                                        </span>
                                                    )}

                                                    {/* App Badges + Quick estebian-access Group Toggle */}
                                                    <div className="flex flex-wrap items-center gap-1">
                                                        {appTags.map((tag) => (
                                                            <span
                                                                key={tag}
                                                                className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                                                                    tag === 'Admin'
                                                                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                                                                        : tag === 'Estebian'
                                                                        ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                                                                        : 'bg-slate-900 border-slate-700/80 text-slate-400'
                                                                }`}
                                                            >
                                                                {tag}
                                                            </span>
                                                        ))}

                                                        {!isAdmin && (
                                                            <button
                                                                type="button"
                                                                disabled={togglingUsername === user.username}
                                                                onClick={() =>
                                                                    onToggleEstebianGroup(
                                                                        user.username,
                                                                        hasEstebianGroup
                                                                    )
                                                                }
                                                                title={
                                                                    hasEstebianGroup
                                                                        ? t(
                                                                              'Revoke estebian-access group',
                                                                              'إلغاء صلاحية estebian-access'
                                                                          )
                                                                        : t(
                                                                              'Grant estebian-access group',
                                                                              'منح صلاحية estebian-access'
                                                                          )
                                                                }
                                                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border transition-colors disabled:opacity-50 ${
                                                                    hasEstebianGroup
                                                                        ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300 hover:bg-rose-500/15 hover:border-rose-500/40 hover:text-rose-300'
                                                                        : 'bg-transparent border-dashed border-slate-700 text-slate-500 hover:border-cyan-500/40 hover:text-cyan-300'
                                                                }`}
                                                            >
                                                                {togglingUsername === user.username
                                                                    ? '...'
                                                                    : hasEstebianGroup
                                                                    ? 'estebian-access ✓'
                                                                    : '+ estebian-access'}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            {/* 3. Estebian Activity Breakdown */}
                                            <td className="py-4 px-4">
                                                {isActive ? (
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span
                                                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                                                                counts.scales > 0
                                                                    ? 'bg-purple-500/10 border-purple-500/30 text-purple-300'
                                                                    : 'bg-slate-900/60 border-slate-800 text-slate-500'
                                                            }`}
                                                        >
                                                            <span>📏</span>
                                                            <span>{t('Scales', 'مقاييس')}:</span>
                                                            <strong className="tabular-nums">{counts.scales}</strong>
                                                        </span>

                                                        <span
                                                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                                                                counts.surveys > 0
                                                                    ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                                                                    : 'bg-slate-900/60 border-slate-800 text-slate-500'
                                                            }`}
                                                        >
                                                            <span>📝</span>
                                                            <span>{t('Surveys', 'استبيانات')}:</span>
                                                            <strong className="tabular-nums">{counts.surveys}</strong>
                                                            {counts.responsesCollected > 0 && (
                                                                <span className="text-[10px] text-emerald-300 ms-0.5">
                                                                    ({counts.responsesCollected}{' '}
                                                                    {t('resp.', 'استجابة')})
                                                                </span>
                                                            )}
                                                        </span>

                                                        <span
                                                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                                                                counts.reports > 0
                                                                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                                                                    : 'bg-slate-900/60 border-slate-800 text-slate-500'
                                                            }`}
                                                        >
                                                            <span>📊</span>
                                                            <span>{t('Reports', 'تقارير')}:</span>
                                                            <strong className="tabular-nums">{counts.reports}</strong>
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-slate-500">
                                                        {t('0 scales · 0 surveys · 0 reports', '0 مقاييس · 0 استبيانات · 0 تقارير')}
                                                    </span>
                                                )}
                                            </td>

                                            {/* 4. Last Activity Date */}
                                            <td className="py-4 px-4 text-xs text-slate-400 whitespace-nowrap">
                                                {profile.lastActivityAt ? (
                                                    <span className="text-slate-200 font-medium">
                                                        {formatDate(profile.lastActivityAt)}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-600">
                                                        {t('Never', 'لا يوجد')}
                                                    </span>
                                                )}
                                            </td>

                                            {/* 5. Drill-down Toggle */}
                                            <td className="py-4 px-4 text-center">
                                                {isActive ? (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExpandedUserId(isExpanded ? null : user.id)
                                                        }
                                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                                                            isExpanded
                                                                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                                                                : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300'
                                                        }`}
                                                    >
                                                        {isExpanded
                                                            ? t('Hide', 'إخفاء')
                                                            : t('Inspect', 'استعراض')}
                                                    </button>
                                                ) : (
                                                    <span className="text-xs text-slate-600">—</span>
                                                )}
                                            </td>
                                        </tr>

                                        {/* Expanded Per-User Activity Breakdown */}
                                        {isExpanded && (
                                            <tr className="bg-slate-950/80">
                                                <td colSpan={5} className="p-4 md:p-5">
                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                        {/* User's Scales */}
                                                        <div className="p-3.5 rounded-xl bg-slate-900/80 border border-purple-500/20">
                                                            <h4 className="text-xs font-bold text-purple-300 uppercase mb-2.5 flex items-center justify-between">
                                                                <span>📏 {t('Scales Created', 'المقاييس المنشأة')}</span>
                                                                <span>{profile.items.scales.length}</span>
                                                            </h4>
                                                            {profile.items.scales.length === 0 ? (
                                                                <p className="text-xs text-slate-500">
                                                                    {t('No scales created.', 'لم ينشئ مقاييس.')}
                                                                </p>
                                                            ) : (
                                                                <ul className="space-y-2 max-h-44 overflow-y-auto pe-1">
                                                                    {profile.items.scales.map((sc) => (
                                                                        <li
                                                                            key={sc.id}
                                                                            className="text-xs p-2 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-center justify-between gap-2"
                                                                        >
                                                                            <span className="text-white font-medium truncate">
                                                                                {sc.title}
                                                                            </span>
                                                                            <span className="text-[10px] text-slate-400 shrink-0">
                                                                                {sc.statements?.length || 0}{' '}
                                                                                {t('items', 'عبارة')}
                                                                            </span>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            )}
                                                        </div>

                                                        {/* User's Surveys */}
                                                        <div className="p-3.5 rounded-xl bg-slate-900/80 border border-cyan-500/20">
                                                            <h4 className="text-xs font-bold text-cyan-300 uppercase mb-2.5 flex items-center justify-between">
                                                                <span>📝 {t('Surveys Created', 'الاستبيانات المنشأة')}</span>
                                                                <span>{profile.items.surveys.length}</span>
                                                            </h4>
                                                            {profile.items.surveys.length === 0 ? (
                                                                <p className="text-xs text-slate-500">
                                                                    {t('No surveys created.', 'لم ينشئ استبيانات.')}
                                                                </p>
                                                            ) : (
                                                                <ul className="space-y-2 max-h-44 overflow-y-auto pe-1">
                                                                    {profile.items.surveys.map((sv) => (
                                                                        <li
                                                                            key={sv.id}
                                                                            className="text-xs p-2 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-center justify-between gap-2"
                                                                        >
                                                                            <div className="min-w-0">
                                                                                <p className="text-white font-medium truncate">
                                                                                    {sv.title}
                                                                                </p>
                                                                                <p className="text-[10px] text-slate-400">
                                                                                    {sv.responseCount}{' '}
                                                                                    {t('responses', 'استجابة')}
                                                                                </p>
                                                                            </div>
                                                                            <span
                                                                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                                                                                    sv.isPublished
                                                                                        ? 'bg-emerald-500/15 text-emerald-300'
                                                                                        : 'bg-amber-500/15 text-amber-300'
                                                                                }`}
                                                                            >
                                                                                {sv.isPublished
                                                                                    ? t('Published', 'منشور')
                                                                                    : t('Draft', 'مسودة')}
                                                                            </span>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            )}
                                                        </div>

                                                        {/* User's Reports */}
                                                        <div className="p-3.5 rounded-xl bg-slate-900/80 border border-amber-500/20">
                                                            <h4 className="text-xs font-bold text-amber-300 uppercase mb-2.5 flex items-center justify-between">
                                                                <span>📊 {t('Reports Generated', 'التقارير المنشأة')}</span>
                                                                <span>{profile.items.reports.length}</span>
                                                            </h4>
                                                            {profile.items.reports.length === 0 ? (
                                                                <p className="text-xs text-slate-500">
                                                                    {t('No reports generated.', 'لم ينشئ تقارير.')}
                                                                </p>
                                                            ) : (
                                                                <ul className="space-y-2 max-h-44 overflow-y-auto pe-1">
                                                                    {profile.items.reports.map((rp) => (
                                                                        <li
                                                                            key={rp.id}
                                                                            className="text-xs p-2 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-center justify-between gap-2"
                                                                        >
                                                                            <div className="min-w-0">
                                                                                <p className="text-white font-medium capitalize truncate">
                                                                                    {rp.type} ({rp.id.slice(0, 6)})
                                                                                </p>
                                                                                <p className="text-[10px] text-slate-400">
                                                                                    {rp.status}
                                                                                </p>
                                                                            </div>
                                                                            {rp.pdfS3Key && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        onDownloadReport(rp.pdfS3Key!)
                                                                                    }
                                                                                    className="px-2 py-1 rounded bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-[10px] font-bold shrink-0"
                                                                                >
                                                                                    ⬇️ {t('File', 'ملف')}
                                                                                </button>
                                                                            )}
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
