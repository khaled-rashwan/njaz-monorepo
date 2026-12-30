'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser } from 'aws-amplify/auth';
import { Survey, Scale, SurveyResponse, Statement, ScaleOption } from '@/lib/types';
import { getPublishedSurveyById, getScaleById, saveResponse, generateId } from '@/lib/storage';
import { captureTesterTokenFromUrl, recordClientSurveySubmitted } from '@/lib/play-store-tracker';

type Step = 'intro' | 'demographics' | 'scales' | 'complete';

interface FlattenedStatement {
    id: string;
    text: string;
    isReversed: boolean;
    dimensionId: string;
    scaleId: string;
    options: ScaleOption[];
}

export default function RespondPage() {
    const params = useParams();
    const surveyId = params.surveyId as string;

    const [survey, setSurvey] = useState<Survey | null>(null);
    const [allStatements, setAllStatements] = useState<FlattenedStatement[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [step, setStep] = useState<Step>('intro');
    const [currentStatementIndex, setCurrentStatementIndex] = useState(0);
    const [demographicAnswers, setDemographicAnswers] = useState<Record<string, any>>({});
    const [scaleAnswers, setScaleAnswers] = useState<Record<string, number>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isStandalone, setIsStandalone] = useState(false);
    const [isAndroidBrowser, setIsAndroidBrowser] = useState(false);
    const [hasTesterToken, setHasTesterToken] = useState(false);
    const [androidIntentUrl, setAndroidIntentUrl] = useState('');
    const [bannerDismissed, setBannerDismissed] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            captureTesterTokenFromUrl();
            const paramsObj = new URLSearchParams(window.location.search);
            const hasToken = Boolean(paramsObj.get('t'));
            const standalone =
                window.matchMedia('(display-mode: standalone)').matches ||
                document.referrer.includes('android-app://');
            const android = /Android/i.test(navigator.userAgent);
            setIsStandalone(standalone);
            setIsAndroidBrowser(!standalone && android);
            setHasTesterToken(hasToken);
            if (!standalone && android && hasToken && surveyId) {
                const fallback = encodeURIComponent(window.location.href);
                const querySuffix = window.location.search || '';
                setAndroidIntentUrl(
                    `intent://www.estebian.njaz.org/respond/${encodeURIComponent(surveyId)}${querySuffix}#Intent;scheme=https;package=org.njaz.estebian;S.browser_fallback_url=${fallback};end`
                );
            }
        }
    }, [surveyId]);

    // Language from survey (single language)
    const language = survey?.language || 'ar';
    const direction = language === 'ar' ? 'rtl' : 'ltr';

    useEffect(() => {
        loadSurvey();
    }, [surveyId]);

    function t(en: string, ar: string) {
        return language === 'ar' ? ar : en;
    }

    async function loadSurvey() {
        try {
            const surveyData = await getPublishedSurveyById(surveyId);
            if (!surveyData) {
                setError(language === 'ar'
                    ? 'الاستبيان غير موجود أو غير منشور'
                    : 'Survey not found or not published');
                setIsLoading(false);
                return;
            }

            setSurvey(surveyData);

            let surveyScales: Scale[] = [];

            // Use snapshots if available, otherwise fetch scales
            if (surveyData.scaleSnapshots) {
                surveyScales = surveyData.scaleSnapshots;
            } else {
                const fetched = await Promise.all(
                    surveyData.scaleIds.map(id => getScaleById(id, 'apiKey'))
                );
                surveyScales = fetched.filter((s): s is Scale => s !== null);
            }

            // Flatten all statements from all scales
            const flattened: FlattenedStatement[] = [];
            surveyScales.forEach(scale => {
                (scale.statements || []).forEach(st => {
                    flattened.push({
                        ...st,
                        scaleId: scale.id,
                        options: scale.options || []
                    });
                });
            });

            setAllStatements(flattened);

        } catch (err) {
            console.error('Error loading survey:', err);
            setError('Error loading survey');
        } finally {
            setIsLoading(false);
        }
    }

    function updateDemographic(fieldId: string, value: any) {
        setDemographicAnswers({ ...demographicAnswers, [fieldId]: value });
    }

    function updateScaleAnswer(statementId: string, value: number) {
        const newAnswers = { ...scaleAnswers, [statementId]: value };
        setScaleAnswers(newAnswers);

        // Auto-advance after selection to improve UX for one-by-one mode
        // Small delay to let the user see their selection
        setTimeout(() => {
            // Need to handle state carefully in timeout
            // If we are at the end, submit. Otherwise advance.
            if (currentStatementIndex < allStatements.length - 1) {
                setCurrentStatementIndex(prev => prev + 1);
            } else {
                // For the last question, we don't auto-submit to avoid accidental submissions
                // But we could if desired. Usually users prefer checking the last one.
            }
        }, 300);
    }

    function nextStep() {
        if (step === 'intro') {
            if (survey?.demographics.length) {
                setStep('demographics');
            } else if (allStatements.length > 0) {
                setStep('scales');
            } else {
                submitResponse();
            }
        } else if (step === 'demographics') {
            // Validate required fields
            const missing = survey?.demographics.filter(d => d.required && !demographicAnswers[d.id]);
            if (missing && missing.length > 0) {
                alert(t('Please fill in all required fields', 'يرجى ملء جميع الحقول المطلوبة'));
                return;
            }
            if (allStatements.length > 0) {
                setStep('scales');
            } else {
                submitResponse();
            }
        } else if (step === 'scales') {
            const currentST = allStatements[currentStatementIndex];
            if (!currentST) return;

            if (scaleAnswers[currentST.id] === undefined) {
                alert(t('Please answer the current question', 'يرجى الإجابة على السؤال الحالي'));
                return;
            }

            if (currentStatementIndex < allStatements.length - 1) {
                setCurrentStatementIndex(currentStatementIndex + 1);
            } else {
                submitResponse();
            }
        }
    }

    function prevStep() {
        if (step === 'demographics') {
            setStep('intro');
        } else if (step === 'scales') {
            if (currentStatementIndex > 0) {
                setCurrentStatementIndex(currentStatementIndex - 1);
            } else if (survey?.demographics.length) {
                setStep('demographics');
            } else {
                setStep('intro');
            }
        }
    }

    async function submitResponse() {
        setIsSubmitting(true);
        try {
            if (!survey) return;

            const response: SurveyResponse = {
                id: generateId(),
                surveyId,
                submittedAt: new Date().toISOString(),
                demographics: demographicAnswers,
                answers: scaleAnswers
            };

            await saveResponse(response);

            // Non-blocking first-party telemetry for Closed Testers / signed-in users
            getCurrentUser()
                .then((u) =>
                    recordClientSurveySubmitted({
                        surveyId,
                        userId: u.userId || u.username,
                        userEmail: u.signInDetails?.loginId || null,
                    })
                )
                .catch(() =>
                    recordClientSurveySubmitted({
                        surveyId,
                    })
                )
                .catch(() => {});

            setStep('complete');
        } catch (error) {
            console.error('Error submitting response:', error);
            alert(t('Error submitting response', 'خطأ في إرسال الاستجابة'));
        } finally {
            setIsSubmitting(false);
        }
    }

    function calculateProgress(): number {
        if (!survey) return 0;

        const totalSteps = (survey.demographics.length > 0 ? 1 : 0) + allStatements.length;
        if (totalSteps === 0) return 0;

        let completedSteps = 0;

        if (step === 'demographics') completedSteps = 0;
        else if (step === 'scales') completedSteps = (survey.demographics.length > 0 ? 1 : 0) + currentStatementIndex;
        else if (step === 'complete') completedSteps = totalSteps;

        return Math.round((completedSteps / totalSteps) * 100);
    }

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#0b0f17]">
                <div className="text-center">
                    <div className="w-10 h-10 border-2 border-white/15 border-t-sky-400 rounded-full animate-spin mx-auto mb-3" />
                    <p className="text-sm text-slate-400">جاري التحميل... / Loading...</p>
                </div>
            </div>
        );
    }

    if (error || !survey) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#0b0f17]" dir={direction}>
                <div className="text-center max-w-md px-4">
                    <svg className="w-14 h-14 mx-auto mb-4 text-rose-400/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <h1 className="text-xl font-bold text-white mb-2">
                        {language === 'ar' ? 'الاستبيان غير متاح' : 'Survey Not Available'}
                    </h1>
                    <p className="text-sm text-slate-400 mb-6">{error}</p>
                    {isStandalone && (
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.1] text-slate-200 hover:bg-white/[0.1] text-sm font-semibold transition-colors"
                        >
                            {language === 'ar' ? 'العودة للرئيسية' : 'Return to Home'}
                        </Link>
                    )}
                </div>
            </div>
        );
    }

    const currentST = allStatements[currentStatementIndex];
    // Show Smart App Banner ONLY for invited Closed Testers (?t=...) on Android browsers;
    // regular survey respondents stay completely distraction-free on mobile web.
    const showAppBanner = isAndroidBrowser && hasTesterToken && Boolean(androidIntentUrl) && !bannerDismissed;

    return (
        <div className="min-h-screen bg-[#0b0f17]" dir={direction}>
            {/* Header */}
            <header className="fixed top-0 left-0 right-0 z-50 bg-[#0b0f17]/90 backdrop-blur-xl border-b border-white/[0.08]">
                {/* Smart App Banner (Invited Closed Testers on Android browsers only) */}
                {showAppBanner && (
                    <div className="bg-[#111827] border-b border-white/[0.08]">
                        <div className="max-w-3xl mx-auto px-3 py-2 flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <button
                                    type="button"
                                    onClick={() => setBannerDismissed(true)}
                                    aria-label={t('Dismiss app banner', 'إخفاء شريط التطبيق')}
                                    className="p-1 -ms-1 rounded-md text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] transition-colors shrink-0"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                                <img
                                    src="/icons/icon-192.png"
                                    alt=""
                                    className="w-7 h-7 rounded-lg border border-white/10 shrink-0"
                                />
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold text-white leading-tight truncate">
                                        {t('Estebian Tester App', 'تطبيق استبيان للمختبرين')}
                                    </p>
                                    <p className="text-[11px] text-slate-400 leading-tight truncate">
                                        {t('Open directly inside the Android app', 'افتح الاستبيان مباشرة داخل التطبيق')}
                                    </p>
                                </div>
                            </div>
                            <a
                                href={androidIntentUrl}
                                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-3.5 py-1.5 rounded-full bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors"
                            >
                                <span>{t('Open', 'فتح')}</span>
                                <svg className={`w-3.5 h-3.5 ${direction === 'rtl' ? '-scale-x-100' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                            </a>
                        </div>
                    </div>
                )}

                {/* Main Survey Bar */}
                <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                        <img
                            src="/icons/icon-192.png"
                            alt="Estebian"
                            className="w-7 h-7 rounded-lg border border-white/10 shrink-0"
                        />
                        <span className="text-sm font-semibold text-white truncate">
                            {survey.title}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        {isStandalone && (
                            <Link
                                href="/"
                                className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium px-2.5 py-1.5 rounded-lg bg-white/[0.05] border border-white/[0.09] text-slate-200 hover:text-white hover:bg-white/[0.09] transition-colors"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                                </svg>
                                <span>{t('Home', 'الرئيسية')}</span>
                            </Link>
                        )}
                        <span className="whitespace-nowrap text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.09] text-slate-300">
                            {language === 'ar' ? 'عربي' : 'EN'}
                        </span>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="h-[2px] bg-white/[0.06]">
                    <div
                        className="h-full bg-sky-400 transition-all duration-300"
                        style={{ width: `${calculateProgress()}%` }}
                    />
                </div>
            </header>

            {/* Content */}
            <main className={`${showAppBanner ? 'pt-32' : 'pt-20'} pb-24 px-4 overflow-x-hidden transition-[padding] duration-200`}>
                <div className="max-w-2xl mx-auto">
                    {/* Intro Step */}
                    {step === 'intro' && (
                        <div className="animate-fade-in">
                            <div className="text-center py-10">
                                <h1 className="text-2xl md:text-3xl font-bold text-white mb-4 tracking-tight">
                                    {survey.title}
                                </h1>
                                {survey.introduction && (
                                    <p className="text-slate-300 text-sm sm:text-base leading-relaxed whitespace-pre-wrap max-w-xl mx-auto">
                                        {survey.introduction}
                                    </p>
                                )}
                            </div>
                            <div className="rounded-2xl bg-[#111827]/80 border border-white/[0.08] p-4 sm:p-5 mb-6">
                                <div className="flex items-start gap-3">
                                    <span className="material-symbols-outlined text-[20px] text-emerald-400 mt-0.5 shrink-0">
                                        verified_user
                                    </span>
                                    <div>
                                        <h4 className="text-sm font-semibold text-white mb-1">
                                            {t('Anonymous Research Participation', 'مشاركة بحثية سرية تماماً')}
                                        </h4>
                                        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                                            {t('Your responses are completely anonymous and used strictly for scientific research. No account or app install is required.',
                                                'إجاباتك سرية تماماً وتُستخدم لأغراض البحث العلمي فقط، ولا يلزم تسجيل حساب أو تنزيل أي تطبيق.')}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={nextStep}
                                className="w-full py-3.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold rounded-xl transition-colors"
                            >
                                {t('Start Survey', 'ابدأ الاستبيان')}
                            </button>
                        </div>
                    )}

                    {/* Demographics Step */}
                    {step === 'demographics' && (
                        <div className="animate-fade-in">
                            <h2 className="text-xl font-bold text-white mb-5">
                                {t('About You', 'معلومات عنك')}
                            </h2>
                            <div className="space-y-4">
                                {survey.demographics.map(field => (
                                    <div key={field.id} className="rounded-2xl bg-[#111827]/80 p-4 sm:p-5 border border-white/[0.08]">
                                        <label className="block mb-2 text-sm">
                                            <span className="text-white font-medium">
                                                {field.label}
                                            </span>
                                            {field.required && <span className="text-rose-400 mx-1">*</span>}
                                        </label>
                                        {field.type === 'text' && (
                                            <input
                                                type="text"
                                                value={demographicAnswers[field.id] || ''}
                                                onChange={(e) => updateDemographic(field.id, e.target.value)}
                                                className="futuristic-input"
                                            />
                                        )}
                                        {field.type === 'number' && (
                                            <input
                                                type="number"
                                                value={demographicAnswers[field.id] || ''}
                                                onChange={(e) => updateDemographic(field.id, e.target.value)}
                                                className="futuristic-input"
                                            />
                                        )}
                                        {field.type === 'date' && (
                                            <input
                                                type="date"
                                                value={demographicAnswers[field.id] || ''}
                                                onChange={(e) => updateDemographic(field.id, e.target.value)}
                                                className="futuristic-input"
                                            />
                                        )}
                                        {field.type === 'select' && field.options && (
                                            <select
                                                value={demographicAnswers[field.id] || ''}
                                                onChange={(e) => updateDemographic(field.id, e.target.value)}
                                                className="futuristic-input"
                                            >
                                                <option value="">{t('Select...', 'اختر...')}</option>
                                                {field.options.filter(opt => opt.trim()).map((opt, i) => (
                                                    <option key={i} value={opt}>{opt}</option>
                                                ))}
                                            </select>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Scales Step - ONE BY ONE */}
                    {step === 'scales' && currentST && (
                        <div key={currentST.id} className="animate-fade-in py-4 sm:py-6">
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-xs font-semibold text-slate-400 tabular-nums">
                                    {t('Item', 'الفقرة')} {currentStatementIndex + 1} / {allStatements.length}
                                </span>
                                <span className="text-xs text-slate-500 tabular-nums">
                                    {calculateProgress()}%
                                </span>
                            </div>

                            <div className="rounded-2xl bg-[#111827]/85 p-6 sm:p-8 border border-white/[0.08]">
                                <p className="text-white text-lg sm:text-2xl font-semibold leading-relaxed mb-8 text-center">
                                    {currentST.text}
                                </p>

                                <div className="space-y-2.5 max-w-md mx-auto">
                                    {currentST.options.map(option => {
                                        const scoreValue = currentST.isReversed
                                            ? (currentST.options.length + 1 - option.value)
                                            : option.value;

                                        const isSelected = scaleAnswers[currentST.id] === scoreValue;

                                        return (
                                            <button
                                                key={option.id}
                                                onClick={() => updateScaleAnswer(currentST.id, scoreValue)}
                                                className={`w-full px-5 py-3.5 rounded-xl text-base font-medium transition-colors border ${isSelected
                                                    ? 'bg-sky-500 border-sky-400 text-slate-950 font-semibold'
                                                    : 'bg-white/[0.03] border-white/[0.09] text-slate-200 hover:border-white/[0.2] hover:bg-white/[0.07]'
                                                    }`}
                                            >
                                                {option.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Complete Step */}
                    {step === 'complete' && (
                        <div className="animate-fade-in text-center py-12">
                            <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center">
                                <span className="material-symbols-outlined text-[32px] text-emerald-400">check</span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-3">
                                {t('Thank You!', 'شكراً لمشاركتك!')}
                            </h1>
                            <p className="text-slate-300 text-base mb-8">
                                {t('Your response has been recorded successfully.',
                                    'تم تسجيل استجابتك بنجاح.')}
                            </p>
                            {isStandalone ? (
                                <Link
                                    href="/"
                                    className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors"
                                >
                                    {t('Return to Estebian', 'العودة للرئيسية')}
                                </Link>
                            ) : (
                                <div className="space-y-4">
                                    <p className="text-xs text-slate-500">
                                        {t('You may safely close this tab.',
                                            'يمكنك إغلاق هذه الصفحة بأمان.')}
                                    </p>
                                    <div className="pt-4 border-t border-white/[0.06] max-w-sm mx-auto">
                                        <Link
                                            href="/"
                                            className="text-xs text-slate-400 hover:text-sky-300 transition-colors"
                                        >
                                            {t('Conducting research? Create psychometric surveys with Estebian →', 'هل أنت باحث؟ أنشئ مقاييسك وحللها تلقائياً عبر استبيان ←')}
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </main>

            {/* Footer Navigation */}
            {step !== 'intro' && step !== 'complete' && (
                <footer className="fixed bottom-0 left-0 right-0 bg-[#0b0f17]/92 backdrop-blur-xl border-t border-white/[0.08] py-3.5">
                    <div className="max-w-2xl mx-auto px-4 flex items-center justify-between">
                        <button
                            onClick={prevStep}
                            className="px-4 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.05] transition-colors text-sm font-medium flex items-center gap-1.5"
                        >
                            <svg className={`w-4 h-4 ${direction === 'rtl' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                            {t('Back', 'رجوع')}
                        </button>

                        {step === 'demographics' && (
                            <button
                                onClick={nextStep}
                                disabled={isSubmitting}
                                className="px-6 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold rounded-xl transition-colors"
                            >
                                {t('Next', 'التالي')}
                            </button>
                        )}

                        {step === 'scales' && (
                            <button
                                onClick={nextStep}
                                disabled={isSubmitting}
                                className={`px-6 py-2.5 text-sm font-bold rounded-xl transition-colors ${
                                    currentStatementIndex === allStatements.length - 1
                                        ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                        : 'bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-white'
                                }`}
                            >
                                {currentStatementIndex === allStatements.length - 1
                                    ? (isSubmitting ? t('Submitting...', 'جاري الإرسال...') : t('Submit', 'إرسال'))
                                    : t('Next', 'التالي')
                                }
                            </button>
                        )}
                    </div>
                </footer>
            )}

            <style jsx global>{`
                @keyframes fade-in {
                    from { opacity: 0; transform: scale(0.98) translateY(10px); }
                    to { opacity: 1; transform: scale(1) translateY(0); }
                }
                .animate-fade-in {
                    animation: fade-in 0.4s cubic-bezier(0.16, 1, 0.3, 1);
                }
            `}</style>
        </div>
    );
}
