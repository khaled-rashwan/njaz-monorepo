'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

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
            <div className="estebian-surface p-4 sm:p-5">
                <div
                    className={`flex flex-col gap-4 ${
                        isHero ? '' : 'lg:flex-row lg:items-center lg:justify-between'
                    }`}
                >
                    {/* Title & Description */}
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[20px] text-sky-400">link</span>
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-sm font-semibold text-white leading-snug">
                                {t('Open a Survey Link', 'المشاركة في استبيان')}
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                                {t(
                                    'Paste a survey link or code to answer directly — no sign-up needed',
                                    'الصق رابط الاستبيان أو رمزه للإجابة مباشرة دون الحاجة لتسجيل حساب'
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Unified Input + Action Controls */}
                    <form
                        onSubmit={handleSubmit}
                        className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 ${
                            isHero ? 'w-full' : 'w-full lg:w-auto lg:min-w-[480px] xl:min-w-[540px]'
                        }`}
                    >
                        <div
                            className={`relative flex items-center flex-1 rounded-xl bg-[#0b0f17] border transition-colors ${
                                detectedId
                                    ? 'border-emerald-500/50'
                                    : 'border-white/[0.1] focus-within:border-sky-400/60'
                            }`}
                        >
                            <span
                                className={`ps-3 pe-1.5 flex items-center pointer-events-none transition-colors ${
                                    detectedId ? 'text-emerald-400' : 'text-slate-500'
                                }`}
                            >
                                <span className="material-symbols-outlined text-[18px]">
                                    {detectedId ? 'check_circle' : 'search'}
                                </span>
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
                                className="w-full min-h-[42px] bg-transparent py-2 pe-2 text-sm text-white placeholder-slate-500 focus:outline-none text-left"
                            />

                            {inputVal && (
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    aria-label={t('Clear', 'مسح')}
                                    className="me-1.5 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors shrink-0"
                                >
                                    <span className="material-symbols-outlined text-[16px]">close</span>
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={handlePasteAndOpen}
                                disabled={isOpening}
                                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.1] text-slate-200 hover:text-white text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-50"
                            >
                                <span className="material-symbols-outlined text-[16px]">content_paste</span>
                                <span>
                                    {inputVal.trim()
                                        ? t('Paste', 'لصق')
                                        : t('Paste & Open', 'لصق وفتح')}
                                </span>
                            </button>

                            <button
                                type="submit"
                                disabled={isOpening}
                                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap disabled:opacity-50"
                            >
                                {isOpening ? (
                                    <span className="w-3.5 h-3.5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <span>{t('Open', 'فتح')}</span>
                                        <span className="material-symbols-outlined text-[16px]">
                                            {direction === 'rtl' ? 'arrow_back' : 'arrow_forward'}
                                        </span>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                {feedback && (
                    <div
                        role="status"
                        className={`mt-3 pt-2.5 border-t border-white/[0.06] flex items-center gap-2 text-xs ${
                            feedback.type === 'warning'
                                ? 'text-amber-300'
                                : feedback.type === 'success'
                                ? 'text-emerald-300'
                                : 'text-sky-300'
                        }`}
                    >
                        <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                feedback.type === 'warning'
                                    ? 'bg-amber-400'
                                    : feedback.type === 'success'
                                    ? 'bg-emerald-400'
                                    : 'bg-sky-400'
                            }`}
                        />
                        <span>{feedback.message}</span>
                    </div>
                )}
            </div>
        </div>
    );
}
