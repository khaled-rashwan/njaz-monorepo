'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FuturisticPanel } from '@njaz/ui-components';

export function extractSurveyId(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;

    // Match /respond/<id> anywhere in pasted text (supports full URLs, relative paths, or shared messages)
    const pathMatch = trimmed.match(/(?:^|\/)respond\/([a-zA-Z0-9_-]{4,64})/);
    if (pathMatch?.[1]) return pathMatch[1];

    // Match a standalone survey ID / code
    if (/^[a-zA-Z0-9_-]{6,64}$/.test(trimmed) && !trimmed.includes('http')) {
        return trimmed;
    }

    return null;
}

interface JoinSurveyPanelProps {
    t: (en: string, ar: string) => string;
    direction: 'rtl' | 'ltr';
    variant?: 'dashboard' | 'hero';
}

type FeedbackState = {
    type: 'info' | 'warning' | 'success';
    message: string;
} | null;

export function JoinSurveyPanel({
    t,
    direction,
    variant = 'dashboard',
}: JoinSurveyPanelProps) {
    const router = useRouter();
    const inputRef = useRef<HTMLInputElement>(null);
    const [inputVal, setInputVal] = useState('');
    const [isOpening, setIsOpening] = useState(false);
    const [feedback, setFeedback] = useState<FeedbackState>(null);

    const detectedId = extractSurveyId(inputVal);
    const isHero = variant === 'hero';

    const openSurvey = (id: string) => {
        setIsOpening(true);
        setFeedback({
            type: 'success',
            message: t('Opening survey...', 'جاري فتح الاستبيان...'),
        });
        router.push(`/respond/${id}`);
    };

    const handlePasteAndOpen = async () => {
        setFeedback(null);
        try {
            if (!navigator.clipboard?.readText) {
                inputRef.current?.focus();
                setFeedback({
                    type: 'info',
                    message: t(
                        'Paste your survey link or code directly into the box.',
                        'الصق رابط الاستبيان أو رمزه مباشرة في الحقل.'
                    ),
                });
                return;
            }

            const text = await navigator.clipboard.readText();
            const id = extractSurveyId(text);
            if (id) {
                setInputVal(text.trim());
                openSurvey(id);
                return;
            }

            inputRef.current?.focus();
            setFeedback({
                type: 'warning',
                message: text.trim()
                    ? t(
                          'Clipboard does not contain a valid Estebian survey link.',
                          'لا تحتوي الحافظة على رابط استبيان صحيح.'
                      )
                    : t(
                          'Your clipboard is empty. Copy a survey link or enter its code.',
                          'الحافظة فارغة. انسخ رابط استبيان أو أدخل رمزه هنا.'
                      ),
            });
        } catch {
            inputRef.current?.focus();
            setFeedback({
                type: 'info',
                message: t(
                    'Clipboard permission is blocked — paste directly into the field.',
                    'تعذّر الوصول للحافظة — الصق الرابط مباشرة داخل الحقل.'
                ),
            });
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (detectedId) {
            openSurvey(detectedId);
            return;
        }

        inputRef.current?.focus();
        setFeedback({
            type: 'warning',
            message: inputVal.trim()
                ? t(
                      'Please enter a valid Estebian survey link or code.',
                      'يرجى إدخال رابط استبيان أو رمز صحيح.'
                  )
                : t(
                      'Paste a survey link or enter its code first.',
                      'الصق رابط الاستبيان أو أدخل رمزه أولاً.'
                  ),
        });
    };

    const handleInputChange = (value: string) => {
        setInputVal(value);
        if (feedback) setFeedback(null);
    };

    const handleClear = () => {
        setInputVal('');
        setFeedback(null);
        inputRef.current?.focus();
    };

    return (
        <div className={isHero ? 'max-w-2xl mx-auto text-start' : 'w-full'}>
            <FuturisticPanel glowColor="cyan" size="sm">
                <div
                    className={`flex flex-col gap-4 ${
                        isHero ? '' : 'lg:flex-row lg:items-center lg:justify-between'
                    }`}
                >
                    {/* Title & Description */}
                    <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0">
                            <svg
                                className="w-5 h-5 text-cyan-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                                />
                            </svg>
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-base font-bold text-white leading-snug">
                                {t('Join a Survey', 'المشاركة في استبيان')}
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                                {t(
                                    'Paste a survey link or enter its code to start right away',
                                    'الصق رابط الاستبيان أو أدخل رمزه للبدء مباشرة'
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Unified Input + Action Controls */}
                    <form
                        onSubmit={handleSubmit}
                        className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 ${
                            isHero ? 'w-full' : 'w-full lg:w-auto lg:min-w-[500px] xl:min-w-[560px]'
                        }`}
                    >
                        {/* Input Field */}
                        <div
                            className={`relative flex items-center flex-1 rounded-xl bg-slate-950/75 border transition-all ${
                                detectedId
                                    ? 'border-emerald-500/50 ring-1 ring-emerald-500/20'
                                    : 'border-slate-700/70 focus-within:border-cyan-400/70 focus-within:ring-2 focus-within:ring-cyan-500/15'
                            }`}
                        >
                            <span
                                className={`ps-3.5 pe-1.5 flex items-center pointer-events-none transition-colors ${
                                    detectedId ? 'text-emerald-400' : 'text-slate-500'
                                }`}
                            >
                                {detectedId ? (
                                    <svg
                                        className="w-4 h-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                        aria-hidden="true"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2.5}
                                            d="M5 13l4 4L19 7"
                                        />
                                    </svg>
                                ) : (
                                    <svg
                                        className="w-4 h-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                        aria-hidden="true"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                        />
                                    </svg>
                                )}
                            </span>

                            <input
                                ref={inputRef}
                                type="text"
                                value={inputVal}
                                onChange={(e) => handleInputChange(e.target.value)}
                                dir="ltr"
                                aria-label={t('Survey link or code', 'رابط الاستبيان أو الرمز')}
                                placeholder={t(
                                    'https://estebian.njaz.org/respond/...',
                                    'الصق الرابط أو الرمز هنا...'
                                )}
                                className="w-full min-h-[44px] bg-transparent py-2.5 pe-2 text-sm text-white placeholder-slate-500 focus:outline-none text-left"
                            />

                            {inputVal && (
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    aria-label={t('Clear', 'مسح')}
                                    className="me-2 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors shrink-0"
                                >
                                    <svg
                                        className="w-4 h-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                        aria-hidden="true"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M6 18L18 6M6 6l12 12"
                                        />
                                    </svg>
                                </button>
                            )}
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={handlePasteAndOpen}
                                disabled={isOpening}
                                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 hover:border-cyan-400/60 text-cyan-300 hover:text-white text-sm font-semibold transition-all whitespace-nowrap disabled:opacity-50"
                            >
                                <svg
                                    className="w-4 h-4 shrink-0"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                                    />
                                </svg>
                                <span>
                                    {inputVal.trim()
                                        ? t('Paste', 'لصق')
                                        : t('Paste & Open', 'لصق وفتح')}
                                </span>
                            </button>

                            <button
                                type="submit"
                                disabled={isOpening}
                                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-slate-950 text-sm font-bold shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/35 transition-all whitespace-nowrap disabled:opacity-50"
                            >
                                {isOpening ? (
                                    <span className="w-4 h-4 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <span>{t('Open', 'فتح')}</span>
                                        <svg
                                            className="w-4 h-4 shrink-0"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                            aria-hidden="true"
                                        >
                                            {direction === 'rtl' ? (
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2.2}
                                                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                                                />
                                            ) : (
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2.2}
                                                    d="M14 5l7 7m0 0l-7 7m7-7H3"
                                                />
                                            )}
                                        </svg>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Inline Feedback */}
                {feedback && (
                    <div
                        role="status"
                        className={`mt-3 pt-2.5 border-t border-slate-800/80 flex items-center gap-2 text-xs ${
                            feedback.type === 'warning'
                                ? 'text-amber-300'
                                : feedback.type === 'success'
                                ? 'text-emerald-300'
                                : 'text-cyan-300'
                        }`}
                    >
                        <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                feedback.type === 'warning'
                                    ? 'bg-amber-400'
                                    : feedback.type === 'success'
                                    ? 'bg-emerald-400'
                                    : 'bg-cyan-400'
                            }`}
                        />
                        <span>{feedback.message}</span>
                    </div>
                )}
            </FuturisticPanel>
        </div>
    );
}
