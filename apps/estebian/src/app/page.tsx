'use client';

import { useState, useEffect } from 'react';
import { getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';
import Link from 'next/link';
import { useLanguage } from '@/components/LanguageContext';
import { EstebianHeader } from '@/components/EstebianHeader';
import { EstebianFooter } from '@/components/EstebianFooter';
import { JoinSurveyPanel } from '@/components/JoinSurveyPanel';
import { getSurveys, getResponses, getReports } from '@/lib/storage';
import { Survey } from '@/lib/types';

interface User {
    username: string;
    email?: string;
    isAdmin?: boolean;
}

interface RecentSurveyItem {
    survey: Survey;
    responseCount: number;
}

export default function DashboardPage() {
    const { t, direction } = useLanguage();
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [stats, setStats] = useState({ surveys: 0, responses: 0, reports: 0 });
    const [recentSurveys, setRecentSurveys] = useState<RecentSurveyItem[]>([]);

    useEffect(() => {
        checkAuth();
    }, []);

    async function checkAuth() {
        try {
            const currentUser = await getCurrentUser();
            let isAdmin = false;
            try {
                const session = await fetchAuthSession();
                const groups = (session.tokens?.accessToken?.payload['cognito:groups'] as string[]) || [];
                isAdmin =
                    groups.includes('admins') ||
                    groups.includes('devplatform-access') ||
                    groups.includes('engineers');
            } catch {
                // ignore
            }
            setUser({
                username: currentUser.username,
                email: currentUser.signInDetails?.loginId,
                isAdmin,
            });
            await loadStats();
        } catch {
            setUser(null);
            setIsLoading(false);
        }
    }

    async function loadStats() {
        try {
            const surveys = await getSurveys();
            const counts: RecentSurveyItem[] = await Promise.all(
                surveys.map(async (survey) => {
                    const res = await getResponses(survey.id);
                    return { survey, responseCount: res.length };
                })
            );

            const totalResponses = counts.reduce((sum, item) => sum + item.responseCount, 0);
            const reports = await getReports('');

            const sortedRecent = [...counts]
                .sort((a, b) => {
                    const ta = new Date(a.survey.updatedAt || a.survey.createdAt || 0).getTime();
                    const tb = new Date(b.survey.updatedAt || b.survey.createdAt || 0).getTime();
                    return tb - ta;
                })
                .slice(0, 5);

            setStats({
                surveys: surveys.length,
                responses: totalResponses,
                reports: reports.length,
            });
            setRecentSurveys(sortedRecent);
        } catch (error) {
            console.error('Error loading dashboard stats:', error);
        } finally {
            setIsLoading(false);
        }
    }

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center futuristic-bg">
                <div className="text-center">
                    <div className="w-10 h-10 border-2 border-white/15 border-t-sky-400 rounded-full animate-spin mx-auto mb-3" />
                    <p className="text-sm text-slate-400">{t('Loading...', 'جاري التحميل...')}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col futuristic-bg" dir={direction}>
            <EstebianHeader />

            <main className="flex-1 pt-24 pb-16 px-4 sm:px-6">
                <div className="max-w-6xl mx-auto">
                    {!user ? (
                        /* ==================== UNAUTHENTICATED LANDING ==================== */
                        <div className="space-y-16 py-4 sm:py-8">
                            {/* Hero */}
                            <section className="text-center max-w-3xl mx-auto animate-fade-in">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.09] text-xs font-medium text-sky-300 mb-6">
                                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                                    <span>
                                        {t(
                                            'Psychometric Scales & Statistical Analysis Workbench',
                                            'بيئة متكاملة للمقاييس النفسية والتحليل الإحصائي'
                                        )}
                                    </span>
                                </div>

                                <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[1.2] mb-5">
                                    {t(
                                        'From Validated Scales to Publication-Ready Statistical Reports',
                                        'من بناء المقاييس العلمية إلى تقارير إحصائية جاهزة للنشر'
                                    )}
                                </h1>

                                <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-2xl mx-auto mb-8">
                                    {t(
                                        'Unlike generic form tools, Estebian understands psychometric dimensions, reversed items, Likert scoring, Cronbach’s α, factor analysis, and automated Word reports — built for academic researchers.',
                                        'على عكس نماذج الاستبيانات التقليدية، صُمم استبيان خصيصاً للباحثين: يدعم أبعاد المقاييس، العبارات المعكوسة، حساب ألفا كرونباخ، التحليل العاملي، وتصدير تقارير Word إحصائية متكاملة.'
                                    )}
                                </p>

                                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                                    <Link
                                        href="/login"
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors"
                                    >
                                        <span>{t('Start Free as a Researcher', 'ابدأ مجاناً كباحث')}</span>
                                        <span className="material-symbols-outlined text-[18px]">
                                            {direction === 'rtl' ? 'arrow_back' : 'arrow_forward'}
                                        </span>
                                    </Link>
                                    <a
                                        href="#how-it-works"
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.09] text-slate-200 font-medium text-sm transition-colors"
                                    >
                                        <span>{t('See What Estebian Computes', 'استعرض مخرجات التحليل')}</span>
                                    </a>
                                </div>

                                <p className="text-xs text-slate-500 mt-4">
                                    {t(
                                        'Respondents answer via any browser link — no account or app download required.',
                                        'المشاركون يجيبون عبر أي متصفح مباشرة — دون الحاجة لتنزيل تطبيق أو إنشاء حساب.'
                                    )}
                                </p>
                            </section>

                            {/* Visual Product Differentiation Preview */}
                            <section id="how-it-works" className="estebian-surface overflow-hidden">
                                <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between gap-3 bg-white/[0.015]">
                                    <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                                        <span className="material-symbols-outlined text-[17px] text-sky-400">analytics</span>
                                        <span>
                                            {t(
                                                'What makes Estebian different from generic forms',
                                                'الفرق الجوهري بين استبيان ونماذج الاستبيانات العامة'
                                            )}
                                        </span>
                                    </div>
                                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                                        {t('Automated SPSS-Grade Output', 'تحليل إحصائي تلقائي')}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x lg:rtl:divide-x-reverse divide-white/[0.07]">
                                    {/* Left: Psychometric Scale Structure */}
                                    <div className="p-6 space-y-4">
                                        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                            {t('1. Psychometric Scale Architecture', '١. هيكلة المقياس النفسي')}
                                        </div>
                                        <div className="space-y-2.5">
                                            {[
                                                {
                                                    title: t('Multi-dimensional Scales', 'أبعاد متعددة للمقياس'),
                                                    meta: t('Auto-grouped sub-scales & total scores', 'تجميع تلقائي للأبعاد والدرجة الكلية'),
                                                    badge: t('3 Dimensions', '٣ أبعاد'),
                                                },
                                                {
                                                    title: t('Automatic Reverse Scoring', 'تصحيح تلقائي للعبارات المعكوسة'),
                                                    meta: t('Mark negative items once — never recode manually', 'حدد العبارات السالبة مرة واحدة دون إعادة ترميز يدوي'),
                                                    badge: t('Reversed Items', 'عبارات معكوسة'),
                                                },
                                                {
                                                    title: t('Bilingual Demographics & Likert', 'بيانات ديموغرافية ومقاييس ليكرت'),
                                                    meta: t('Custom 3, 5, or 7-point weights with full RTL/LTR', 'أوزان ثلاثية أو خماسية أو سباعية بدعم كامل للعربية'),
                                                    badge: t('5-Point Likert', 'ليكرت خماسي'),
                                                },
                                            ].map((row) => (
                                                <div
                                                    key={row.title}
                                                    className="flex items-start justify-between gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-medium text-white">{row.title}</p>
                                                        <p className="text-xs text-slate-400 mt-0.5">{row.meta}</p>
                                                    </div>
                                                    <span className="shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-md bg-white/[0.05] text-slate-300 border border-white/[0.08]">
                                                        {row.badge}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Right: Real Statistical Output Preview */}
                                    <div className="p-6 space-y-4">
                                        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                            {t('2. Instant Statistical & Word (.docx) Engine', '٢. محرك التحليل الإحصائي وتصدير Word')}
                                        </div>

                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                            {[
                                                { label: t("Cronbach's α", 'ألفا كرونباخ'), value: '0.89', sub: t('High Reliability', 'ثبات مرتفع'), tone: 'text-emerald-300' },
                                                { label: t('KMO / EFA', 'التحليل العاملي'), value: '0.84', sub: t('Construct Validity', 'صدق بنائي'), tone: 'text-sky-300' },
                                                { label: t('ANOVA / t-test', 'اختبارات الفروق'), value: 'p < .01', sub: t('Group Differences', 'دلالة الفروق'), tone: 'text-amber-300' },
                                            ].map((stat) => (
                                                <div
                                                    key={stat.label}
                                                    className="p-3 rounded-xl bg-[#0b0f17] border border-white/[0.07]"
                                                >
                                                    <div className="text-[11px] text-slate-400">{stat.label}</div>
                                                    <div className={`text-lg font-bold tabular-nums mt-1 ${stat.tone}`} dir="ltr">
                                                        {stat.value}
                                                    </div>
                                                    <div className="text-[11px] text-slate-500 mt-0.5">{stat.sub}</div>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                            {[
                                                t('Descriptive Stats', 'الإحصاء الوصفي'),
                                                t('Normality (Shapiro-Wilk)', 'الاعتدالية'),
                                                t('Pearson / Spearman', 'الارتباط'),
                                                t('Linear Regression', 'الانحدار'),
                                                t('Mediation Analysis', 'تحليل الوساطة'),
                                                t('APA Word (.docx) Tables', 'جداول Word جاهزة'),
                                            ].map((tag) => (
                                                <span
                                                    key={tag}
                                                    className="text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.07] text-slate-300"
                                                >
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* Join a Survey Panel */}
                            <section>
                                <JoinSurveyPanel t={t} direction={direction} variant="hero" />
                            </section>

                            {/* Clean 3-Step Workflow */}
                            <section>
                                <div className="text-center mb-8">
                                    <h2 className="text-xl sm:text-2xl font-bold text-white">
                                        {t('Three Steps From Design to Results', 'ثلاث خطوات من التصميم إلى النتائج')}
                                    </h2>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {[
                                        {
                                            step: '01',
                                            icon: 'psychology',
                                            title: t('Build or Reuse Scales', 'ابنِ المقاييس أو اختر من المكتبة'),
                                            desc: t(
                                                'Organize dimensions, statements, and reversed items in your reusable scale library.',
                                                'نظّم الأبعاد والعبارات والعبارات المعكوسة داخل مكتبة مقاييس قابلة لإعادة الاستخدام.'
                                            ),
                                        },
                                        {
                                            step: '02',
                                            icon: 'share',
                                            title: t('Collect via Simple Web Link', 'اجمع البيانات برابط ويب مباشر'),
                                            desc: t(
                                                'Share one clean link on WhatsApp or email. Participants answer on any phone without installing an app.',
                                                'شارك رابطاً واحداً عبر واتساب أو البريد. يجيب المشاركون من أي هاتف دون تنزيل أي تطبيق.'
                                            ),
                                        },
                                        {
                                            step: '03',
                                            icon: 'description',
                                            title: t('Export Full Statistical Report', 'صدّر التقرير الإحصائي الكامل'),
                                            desc: t(
                                                'Run reliability, validity, and hypothesis tests in one click and download formatted Word tables.',
                                                'نفّذ اختبارات الثبات والصدق والفروق بضغطة واحدة وحمّل الجداول منسقة بصيغة Word.'
                                            ),
                                        },
                                    ].map((item) => (
                                        <div key={item.step} className="estebian-surface p-6">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center">
                                                    <span className="material-symbols-outlined text-[20px] text-sky-400">
                                                        {item.icon}
                                                    </span>
                                                </div>
                                                <span className="text-xs font-mono text-slate-500">{item.step}</span>
                                            </div>
                                            <h3 className="text-base font-semibold text-white mb-2">{item.title}</h3>
                                            <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* Researcher Companion App Note */}
                            <section className="estebian-surface p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                                <div className="space-y-1.5 max-w-2xl">
                                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300">
                                        <span className="material-symbols-outlined text-[16px]">smartphone</span>
                                        <span>{t('Android Researcher Companion', 'تطبيق أندرويد للباحثين')}</span>
                                    </div>
                                    <h3 className="text-lg font-bold text-white">
                                        {t(
                                            'Built for Researchers on the Go — Frictionless Web for Respondents',
                                            'مُصمم للباحث لمتابعة دراسته من الهاتف — مع إجابة فورية عبر الويب للمشاركين'
                                        )}
                                    </h3>
                                    <p className="text-sm text-slate-400">
                                        {t(
                                            'Track live response counts, share survey links, and review generated statistical reports from your Android phone while respondents answer smoothly in any browser.',
                                            'تابع عدد الاستجابات لحظياً وشارك روابط استبياناتك وراجع التقارير الإحصائية من هاتفك، بينما يجيب المشاركون بسهولة عبر المتصفح.'
                                        )}
                                    </p>
                                </div>
                                <Link
                                    href="/login"
                                    className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-950 hover:bg-slate-200 font-semibold text-sm transition-colors"
                                >
                                    <span>{t('Create Free Account', 'أنشئ حساباً مجانياً')}</span>
                                </Link>
                            </section>
                        </div>
                    ) : (
                        /* ==================== AUTHENTICATED RESEARCHER DASHBOARD ==================== */
                        <div className="space-y-6 animate-fade-in">
                            {/* Top Greeting & Primary Action */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>
                                    <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                                        {t('Research Workspace', 'مساحة العمل البحثية')}
                                    </h1>
                                    <p className="text-sm text-slate-400 mt-1">
                                        {t(
                                            'Build psychometric scales, collect responses, and generate statistical reports.',
                                            'ابنِ المقاييس النفسية، اجمع الاستجابات، وأصدر التقارير الإحصائية.'
                                        )}
                                    </p>
                                </div>

                                <div className="flex items-center gap-2.5">
                                    {user.isAdmin && (
                                        <Link
                                            href="/admin"
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.1] text-slate-200 text-xs font-semibold transition-colors"
                                        >
                                            <span className="material-symbols-outlined text-[16px] text-sky-400">
                                                admin_panel_settings
                                            </span>
                                            <span>{t('Admin Center', 'مركز الإدارة')}</span>
                                        </Link>
                                    )}
                                    <Link
                                        href="/surveys/new"
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors"
                                    >
                                        <span className="material-symbols-outlined text-[16px]">add</span>
                                        <span>{t('New Survey', 'استبيان جديد')}</span>
                                    </Link>
                                </div>
                            </div>

                            {/* Unified Apple-Style KPI Strip */}
                            <div className="estebian-surface overflow-hidden">
                                <div className="grid grid-cols-3 divide-x rtl:divide-x-reverse divide-white/[0.07]">
                                    <div className="p-4 sm:p-5">
                                        <div className="text-xs text-slate-400">{t('Active Surveys', 'الاستبيانات')}</div>
                                        <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums mt-1">
                                            {stats.surveys}
                                        </div>
                                    </div>
                                    <div className="p-4 sm:p-5">
                                        <div className="text-xs text-slate-400">{t('Total Responses', 'الاستجابات')}</div>
                                        <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums mt-1">
                                            {stats.responses}
                                        </div>
                                    </div>
                                    <div className="p-4 sm:p-5">
                                        <div className="text-xs text-slate-400">{t('Reports', 'التقارير')}</div>
                                        <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums mt-1">
                                            {stats.reports}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 4 Clean Quick Action Cards */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                {[
                                    {
                                        href: '/scales',
                                        icon: 'psychology',
                                        accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
                                        title: t('Scale Library', 'مكتبة المقاييس'),
                                        desc: t('Manage dimensions & reversed items', 'إدارة الأبعاد والعبارات المعكوسة'),
                                    },
                                    {
                                        href: '/surveys',
                                        icon: 'ballot',
                                        accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
                                        title: t('My Surveys', 'استبياناتي'),
                                        desc: t('Share links & track live responses', 'مشاركة الروابط ومتابعة الاستجابات'),
                                    },
                                    {
                                        href: '/surveys/new',
                                        icon: 'add_circle',
                                        accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
                                        title: t('New Survey', 'استبيان جديد'),
                                        desc: t('Combine scales & demographics', 'دمج المقاييس والبيانات الديموغرافية'),
                                    },
                                    {
                                        href: '/reports',
                                        icon: 'analytics',
                                        accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
                                        title: t('Statistical Reports', 'التقارير الإحصائية'),
                                        desc: t('Reliability, tests & Word export', 'الثبات والاختبارات وتصدير Word'),
                                    },
                                ].map((card) => (
                                    <Link
                                        key={card.href}
                                        href={card.href}
                                        className="group estebian-surface p-5 flex items-start gap-3.5 hover:bg-white/[0.03]"
                                    >
                                        <div
                                            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.accent}`}
                                        >
                                            <span className="material-symbols-outlined text-[20px]">{card.icon}</span>
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-sm font-semibold text-white group-hover:text-sky-300 transition-colors">
                                                {card.title}
                                            </h3>
                                            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{card.desc}</p>
                                        </div>
                                    </Link>
                                ))}
                            </div>

                            {/* Join Survey Quick Bar */}
                            <JoinSurveyPanel t={t} direction={direction} variant="dashboard" />

                            {/* Recent Surveys List */}
                            <section className="estebian-surface overflow-hidden">
                                <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between">
                                    <h2 className="text-sm font-semibold text-white">
                                        {t('Recent Surveys', 'أحدث الاستبيانات')}
                                    </h2>
                                    <Link
                                        href="/surveys"
                                        className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors"
                                    >
                                        {t('View all', 'عرض الكل')}
                                    </Link>
                                </div>

                                {recentSurveys.length === 0 ? (
                                    <div className="px-5 py-10 text-center">
                                        <p className="text-sm text-slate-400">
                                            {t('No surveys created yet.', 'لم تقم بإنشاء أي استبيان بعد.')}
                                        </p>
                                        <Link
                                            href="/surveys/new"
                                            className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-white transition-colors"
                                        >
                                            <span className="material-symbols-outlined text-[15px]">add</span>
                                            <span>{t('Create your first survey', 'أنشئ استبيانك الأول')}</span>
                                        </Link>
                                    </div>
                                ) : (
                                    <div className="divide-y divide-white/[0.06]">
                                        {recentSurveys.map(({ survey, responseCount }) => (
                                            <div
                                                key={survey.id}
                                                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <Link
                                                            href={`/surveys/${survey.id}`}
                                                            className="text-sm font-medium text-white hover:text-sky-300 truncate transition-colors"
                                                        >
                                                            {survey.title}
                                                        </Link>
                                                        <span
                                                            className={`text-[11px] px-2 py-0.5 rounded-full border shrink-0 ${
                                                                survey.isPublished
                                                                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                                                                    : 'bg-white/[0.04] border-white/[0.08] text-slate-400'
                                                            }`}
                                                        >
                                                            {survey.isPublished
                                                                ? t('Published', 'منشور')
                                                                : t('Draft', 'مسودة')}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                                                        {responseCount} {t('responses', 'استجابة')}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-2 shrink-0">
                                                    <Link
                                                        href={`/surveys/${survey.id}/results`}
                                                        className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-medium text-slate-200 transition-colors"
                                                    >
                                                        {t('Results', 'النتائج')}
                                                    </Link>
                                                    <Link
                                                        href={`/surveys/${survey.id}/reports`}
                                                        className="px-3 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/20 text-xs font-medium text-sky-300 transition-colors"
                                                    >
                                                        {t('Reports', 'التقارير')}
                                                    </Link>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </div>
                    )}
                </div>
            </main>

            <EstebianFooter />
        </div>
    );
}
