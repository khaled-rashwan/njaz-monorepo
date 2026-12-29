'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
    signIn,
    signUp,
    confirmSignUp,
    signOut,
    getCurrentUser,
    resetPassword,
    confirmResetPassword,
} from 'aws-amplify/auth';
import { useLanguage, LanguageSwitcher } from '@/components/LanguageContext';

type AuthMode = 'signin' | 'signup' | 'confirm' | 'forgot' | 'reset';

interface PasswordRule {
    id: string;
    met: boolean;
    labelEn: string;
    labelAr: string;
}

function getPasswordRules(pw: string): PasswordRule[] {
    return [
        {
            id: 'length',
            met: pw.length >= 8,
            labelEn: 'At least 8 characters',
            labelAr: '8 أحرف على الأقل',
        },
        {
            id: 'upper',
            met: /[A-Z]/.test(pw),
            labelEn: 'One uppercase English letter (A–Z)',
            labelAr: 'حرف إنجليزي كبير (A-Z)',
        },
        {
            id: 'lower',
            met: /[a-z]/.test(pw),
            labelEn: 'One lowercase English letter (a–z)',
            labelAr: 'حرف إنجليزي صغير (a-z)',
        },
        {
            id: 'number',
            met: /[0-9]/.test(pw),
            labelEn: 'One number (0–9)',
            labelAr: 'رقم واحد على الأقل (0-9)',
        },
        {
            id: 'symbol',
            met: /[^A-Za-z0-9\s]/.test(pw),
            labelEn: 'One special symbol (e.g. @ # ! $ %)',
            labelAr: 'رمز خاص واحد (مثل @ # ! $ %)',
        },
    ];
}

function getSafeRedirectUrl(raw: string | null): string {
    if (!raw) return '/';
    try {
        if (raw.startsWith('/') && !raw.startsWith('//')) {
            return raw.startsWith('/login') ? '/' : raw;
        }
        const parsed = new URL(raw);
        const host = parsed.hostname.toLowerCase();
        if (
            host === 'njaz.org' ||
            host.endsWith('.njaz.org') ||
            host === 'localhost'
        ) {
            if (typeof window !== 'undefined' && parsed.origin === window.location.origin) {
                return parsed.pathname.startsWith('/login') ? '/' : `${parsed.pathname}${parsed.search}${parsed.hash}`;
            }
            return raw;
        }
    } catch {
        // Ignore malformed redirect_url
    }
    return '/';
}

function EstebianLoginContent() {
    const { t, direction } = useLanguage();
    const searchParams = useSearchParams();
    const redirectTarget = getSafeRedirectUrl(searchParams.get('redirect_url'));

    const [mode, setMode] = useState<AuthMode>('signin');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [code, setCode] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        let mounted = true;
        async function checkExistingSession() {
            try {
                await getCurrentUser();
                if (mounted) {
                    window.location.href = redirectTarget;
                    return;
                }
            } catch {
                // Not signed in
            }
            if (mounted) setIsCheckingAuth(false);
        }
        checkExistingSession();
        return () => {
            mounted = false;
        };
    }, [redirectTarget]);

    const doSignIn = async (userEmail: string, userPassword: string) => {
        try {
            await signIn({ username: userEmail, password: userPassword });
        } catch (err: any) {
            const msg = err?.message || '';
            if (msg.includes('already a signed in user') || err?.name === 'SignInException') {
                try {
                    await signOut();
                } catch {
                    // Ignore recovery signOut failure
                }
                await signIn({ username: userEmail, password: userPassword });
            } else {
                throw err;
            }
        }
        window.location.href = redirectTarget;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setInfo('');

        if (mode === 'signup' || mode === 'reset') {
            const targetPw = mode === 'signup' ? password : newPassword;
            const unmet = getPasswordRules(targetPw).filter((r) => !r.met);
            if (unmet.length > 0) {
                const missingList = unmet
                    .map((r) => `• ${t(r.labelEn, r.labelAr)}`)
                    .join('\n');
                setError(
                    `${t(
                        'Please complete all password requirements:',
                        'يرجى استيفاء جميع شروط كلمة المرور التالية:'
                    )}\n${missingList}`
                );
                return;
            }
        }

        setIsSubmitting(true);

        try {
            const trimmedEmail = email.trim();
            if (mode === 'signin') {
                await doSignIn(trimmedEmail, password);
            } else if (mode === 'signup') {
                const res = await signUp({
                    username: trimmedEmail,
                    password,
                    options: {
                        userAttributes: { email: trimmedEmail },
                    },
                });
                if (!res.isSignUpComplete) {
                    setInfo(
                        t(
                            'We sent a verification code to your email.',
                            'تم إرسال رمز التحقق إلى بريدك الإلكتروني.'
                        )
                    );
                    setMode('confirm');
                } else {
                    await doSignIn(trimmedEmail, password);
                }
            } else if (mode === 'confirm') {
                await confirmSignUp({
                    username: trimmedEmail,
                    confirmationCode: code.trim(),
                });
                await doSignIn(trimmedEmail, password);
            } else if (mode === 'forgot') {
                await resetPassword({ username: trimmedEmail });
                setInfo(
                    t(
                        'A password reset code has been sent to your email.',
                        'تم إرسال رمز إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.'
                    )
                );
                setMode('reset');
            } else if (mode === 'reset') {
                await confirmResetPassword({
                    username: trimmedEmail,
                    confirmationCode: code.trim(),
                    newPassword,
                });
                setInfo(
                    t(
                        'Password updated! You can sign in now.',
                        'تم تحديث كلمة المرور بنجاح! يمكنك تسجيل الدخول الآن.'
                    )
                );
                setPassword(newPassword);
                setCode('');
                setNewPassword('');
                setMode('signin');
            }
        } catch (err: any) {
            setError(err?.message || t('An error occurred. Please try again.', 'حدث خطأ. يرجى المحاولة مرة أخرى.'));
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isCheckingAuth) {
        return (
            <div className="min-h-screen flex items-center justify-center futuristic-bg" dir={direction}>
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-slate-400 text-sm">{t('Checking session...', 'جاري التحقق من الجلسة...')}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col justify-between futuristic-bg px-4 py-6" dir={direction}>
            {/* Top Bar */}
            <div className="w-full max-w-md mx-auto flex items-center justify-between">
                <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-cyan-400 transition-colors"
                >
                    <span className="material-symbols-outlined text-lg">
                        {direction === 'rtl' ? 'arrow_forward' : 'arrow_back'}
                    </span>
                    <span>{t('Home', 'الرئيسية')}</span>
                </Link>
                <LanguageSwitcher />
            </div>

            {/* Main Card */}
            <div className="w-full max-w-md mx-auto my-8">
                {/* Brand Header */}
                <div className="flex flex-col items-center text-center mb-6">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden shadow-lg shadow-cyan-500/20 border border-cyan-500/30 mb-4">
                        <img
                            src="/icons/icon-192.png"
                            alt="Estebian"
                            className="w-full h-full object-cover"
                        />
                    </div>
                    <h1 className="text-2xl font-bold text-white">
                        {t('Estebian', 'استبيان')}
                    </h1>
                    <p className="text-xs text-slate-400 mt-1">
                        {mode === 'signin' && t('Sign in to manage your surveys and reports', 'سجل دخولك لإدارة استبياناتك وتقاريرك')}
                        {mode === 'signup' && t('Create your account to get started', 'أنشئ حسابك للبدء مجاناً')}
                        {mode === 'confirm' && t('Enter the 6-digit verification code', 'أدخل رمز التحقق المرسل لبريدك الإلكتروني')}
                        {mode === 'forgot' && t('Enter your email to reset your password', 'أدخل بريدك الإلكتروني لإعادة تعيين كلمة المرور')}
                        {mode === 'reset' && t('Enter the reset code and your new password', 'أدخل رمز التحقق وكلمة المرور الجديدة')}
                    </p>
                </div>

                {/* Form Panel */}
                <div className="rounded-2xl p-6 bg-slate-900/80 border border-cyan-500/20 backdrop-blur-xl shadow-2xl shadow-black/40">
                    {error && (
                        <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm whitespace-pre-line">
                            {error}
                        </div>
                    )}

                    {info && (
                        <div className="mb-4 p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-sm">
                            {info}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {(mode === 'signin' || mode === 'signup' || mode === 'forgot') && (
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                    {t('Email Address', 'البريد الإلكتروني')}
                                </label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    autoComplete="email"
                                    dir="ltr"
                                    className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                                    placeholder="you@example.com"
                                />
                            </div>
                        )}

                        {(mode === 'signin' || mode === 'signup') && (
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="block text-sm font-medium text-slate-300">
                                        {t('Password', 'كلمة المرور')}
                                    </label>
                                    {mode === 'signin' && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setError('');
                                                setInfo('');
                                                setMode('forgot');
                                            }}
                                            className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                                        >
                                            {t('Forgot password?', 'نسيت كلمة المرور؟')}
                                        </button>
                                    )}
                                </div>
                                <div className="relative" dir="ltr">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        minLength={8}
                                        autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                                        dir="ltr"
                                        className="w-full pl-4 pr-11 py-3 rounded-xl bg-slate-950/80 border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                                        placeholder={mode === 'signup' ? t('Create a strong password', 'أنشئ كلمة مرور قوية') : '••••••••'}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((v) => !v)}
                                        aria-label={showPassword ? t('Hide password', 'إخفاء كلمة المرور') : t('Show password', 'إظهار كلمة المرور')}
                                        className="absolute inset-y-0 right-2.5 my-auto h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800/70 transition-colors"
                                    >
                                        <span className="material-symbols-outlined text-lg">
                                            {showPassword ? 'visibility_off' : 'visibility'}
                                        </span>
                                    </button>
                                </div>

                                {mode === 'signup' && (
                                    <div className="mt-2.5 p-3 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-1.5">
                                        <p className="text-[11px] font-semibold text-slate-300 mb-1">
                                            {t('Password requirements:', 'شروط كلمة المرور المطلوبة:')}
                                        </p>
                                        <ul className="space-y-1">
                                            {getPasswordRules(password).map((rule) => (
                                                <li
                                                    key={rule.id}
                                                    className={`flex items-center gap-2 text-xs transition-colors ${
                                                        rule.met ? 'text-emerald-400' : 'text-slate-400'
                                                    }`}
                                                >
                                                    <span className="material-symbols-outlined text-sm shrink-0">
                                                        {rule.met ? 'check_circle' : 'radio_button_unchecked'}
                                                    </span>
                                                    <span>{t(rule.labelEn, rule.labelAr)}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}

                        {(mode === 'confirm' || mode === 'reset') && (
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                    {t('Verification Code', 'رمز التحقق')}
                                </label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    value={code}
                                    onChange={(e) => setCode(e.target.value)}
                                    required
                                    maxLength={6}
                                    dir="ltr"
                                    className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 transition-all text-center text-xl tracking-widest font-mono"
                                    placeholder="000000"
                                />
                            </div>
                        )}

                        {mode === 'reset' && (
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                                    {t('New Password', 'كلمة المرور الجديدة')}
                                </label>
                                <div className="relative" dir="ltr">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        dir="ltr"
                                        className="w-full pl-4 pr-11 py-3 rounded-xl bg-slate-950/80 border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                                        placeholder={t('Create a strong password', 'أنشئ كلمة مرور قوية')}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((v) => !v)}
                                        aria-label={showPassword ? t('Hide password', 'إخفاء كلمة المرور') : t('Show password', 'إظهار كلمة المرور')}
                                        className="absolute inset-y-0 right-2.5 my-auto h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800/70 transition-colors"
                                    >
                                        <span className="material-symbols-outlined text-lg">
                                            {showPassword ? 'visibility_off' : 'visibility'}
                                        </span>
                                    </button>
                                </div>

                                <div className="mt-2.5 p-3 rounded-xl bg-slate-950/70 border border-slate-800/90 space-y-1.5">
                                    <p className="text-[11px] font-semibold text-slate-300 mb-1">
                                        {t('Password requirements:', 'شروط كلمة المرور المطلوبة:')}
                                    </p>
                                    <ul className="space-y-1">
                                        {getPasswordRules(newPassword).map((rule) => (
                                            <li
                                                key={rule.id}
                                                className={`flex items-center gap-2 text-xs transition-colors ${
                                                    rule.met ? 'text-emerald-400' : 'text-slate-400'
                                                }`}
                                            >
                                                <span className="material-symbols-outlined text-sm shrink-0">
                                                    {rule.met ? 'check_circle' : 'radio_button_unchecked'}
                                                </span>
                                                <span>{t(rule.labelEn, rule.labelAr)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full futuristic-btn-primary py-3.5 text-base font-bold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>{t('Please wait...', 'جاري المعالجة...')}</span>
                                </>
                            ) : (
                                <>
                                    {mode === 'signin' && t('Sign In', 'تسجيل الدخول')}
                                    {mode === 'signup' && t('Create Account', 'إنشاء حساب')}
                                    {mode === 'confirm' && t('Verify & Sign In', 'تأكيد وتسجيل الدخول')}
                                    {mode === 'forgot' && t('Send Reset Code', 'إرسال رمز إعادة التعيين')}
                                    {mode === 'reset' && t('Update Password', 'تحديث كلمة المرور')}
                                </>
                            )}
                        </button>
                    </form>

                    {/* Mode Switcher */}
                    <div className="mt-5 pt-4 border-t border-slate-800 text-center text-sm text-slate-400">
                        {mode === 'signin' && (
                            <p>
                                {t("Don't have an account?", 'ليس لديك حساب؟')}{' '}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setError('');
                                        setInfo('');
                                        setMode('signup');
                                    }}
                                    className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
                                >
                                    {t('Sign up', 'إنشاء حساب')}
                                </button>
                            </p>
                        )}
                        {mode !== 'signin' && (
                            <button
                                type="button"
                                onClick={() => {
                                    setError('');
                                    setInfo('');
                                    setMode('signin');
                                }}
                                className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
                            >
                                {t('Back to Sign In', 'العودة لتسجيل الدخول')}
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Subtle Parent Brand Footer */}
            <div className="w-full max-w-md mx-auto text-center text-xs text-slate-500">
                <span>{t('Part of the Njaz Platform', 'إحدى منصات إنجاز (Njaz)')}</span>
            </div>
        </div>
    );
}

export default function EstebianLoginPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen flex items-center justify-center futuristic-bg">
                    <div className="w-12 h-12 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
                </div>
            }
        >
            <EstebianLoginContent />
        </Suspense>
    );
}
