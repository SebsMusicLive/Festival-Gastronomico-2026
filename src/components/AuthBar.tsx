import { useState, useEffect, useCallback, type FormEvent } from 'react';
import {
    Mail,
    User,
    KeyRound,
    RefreshCw,
    LogOut,
    CheckCircle2,
    ArrowLeft,
    AlertCircle,
} from 'lucide-react';

export interface VerifiedUser {
    full_name: string;
    email: string;
    session_token: string;
}

interface AuthBarProps {
    user: VerifiedUser | null;
    darkMode: boolean;
    onLoginSuccess: (user: VerifiedUser) => void;
    onLogout: () => void;
    onNotify: (type: 'ok' | 'err', msg: string) => void;
}

const RESEND_COOLDOWN_SECONDS = 60;

export function AuthBar({
    user,
    darkMode,
    onLoginSuccess,
    onLogout,
    onNotify,
}: AuthBarProps) {
    const [step, setStep] = useState<'request' | 'verify'>('request');
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);

    const [resendCooldown, setResendCooldown] = useState(0);
    const [resendAvailableAt, setResendAvailableAt] = useState(0);

    const startResendCooldown = useCallback(
        (seconds = RESEND_COOLDOWN_SECONDS) => {
            setResendAvailableAt(Date.now() + seconds * 1000);
            setResendCooldown(seconds);
        },
        []
    );

    useEffect(() => {
        if (resendAvailableAt === 0) return;

        const updateRemaining = () => {
            const remaining = Math.max(
                0,
                Math.ceil((resendAvailableAt - Date.now()) / 1000)
            );
            setResendCooldown(remaining);
            if (remaining === 0) {
                setResendAvailableAt(0);
            }
        };

        updateRemaining();
        const intervalId = window.setInterval(updateRemaining, 1000);
        return () => window.clearInterval(intervalId);
    }, [resendAvailableAt]);

    const sendOtp = async (isResend: boolean) => {
        const cleanName = fullName.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (!cleanName || !cleanEmail) {
            onNotify('err', 'Ingresa tu nombre completo y tu correo electrónico.');
            return;
        }

        if (isResend) {
            if (resendCooldown > 0 || resending || loading) return;
            setResending(true);
        } else {
            if (loading || resending) return;
            setLoading(true);
        }

        try {
            const res = await fetch('/api/auth/send-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName: cleanName, email: cleanEmail }),
            });

            const data = (await res.json().catch(() => ({}))) as { error?: string };
            if (!res.ok) {
                throw new Error(data.error || 'No se pudo enviar el código.');
            }

            setCode('');
            setStep('verify');
            startResendCooldown();
            onNotify(
                'ok',
                isResend
                    ? '¡Nuevo código enviado! Revisa tu bandeja de entrada y también Spam.'
                    : 'Te enviamos un código de 6 dígitos. Revisa tu bandeja y Spam.'
            );
        } catch (err: unknown) {
            onNotify(
                'err',
                err instanceof Error
                    ? err.message
                    : 'Ocurrió un error al enviar el correo.'
            );
        } finally {
            if (isResend) setResending(false);
            else setLoading(false);
        }
    };

    const handleRequestSubmit = (e: FormEvent) => {
        e.preventDefault();
        void sendOtp(false);
    };

    const handleVerifySubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (loading || resending) return;

        const cleanCode = code.trim();
        if (cleanCode.length !== 6) {
            onNotify('err', 'Escribe el código numérico de 6 dígitos.');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch('/api/auth/verify-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: email.trim().toLowerCase(),
                    fullName: fullName.trim(),
                    code: cleanCode,
                }),
            });

            const data = (await res.json().catch(() => ({}))) as {
                error?: string;
                user?: Partial<VerifiedUser>;
                full_name?: string;
                fullName?: string;
                email?: string;
                session_token?: string;
                sessionToken?: string;
            };

            if (!res.ok) {
                throw new Error(data.error || 'Código inválido o expirado.');
            }

            const verifiedUser: VerifiedUser = {
                full_name:
                    data.user?.full_name ||
                    data.full_name ||
                    data.fullName ||
                    fullName.trim(),
                email: data.user?.email || data.email || email.trim().toLowerCase(),
                session_token:
                    data.user?.session_token ||
                    data.session_token ||
                    data.sessionToken ||
                    '',
            };

            if (!verifiedUser.session_token) {
                throw new Error('La respuesta del servidor no incluyó la sesión.');
            }

            setCode('');
            setStep('request');
            setResendAvailableAt(0);
            setResendCooldown(0);
            onLoginSuccess(verifiedUser);
            onNotify('ok', `¡Bienvenido, ${verifiedUser.full_name}! Ya puedes votar.`);
        } catch (err: unknown) {
            onNotify(
                'err',
                err instanceof Error ? err.message : 'No se pudo verificar el código.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleChangeEmail = () => {
        setStep('request');
        setCode('');
        setResendAvailableAt(0);
        setResendCooldown(0);
    };

    const surfaceClass = darkMode
        ? 'bg-slate-900/85 border-white/10 text-slate-100 backdrop-blur-xl'
        : 'bg-white border-slate-200/80 text-slate-900 shadow-sm';

    const inputClass = darkMode
        ? 'bg-slate-950/70 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-amarillo-mazorca'
        : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-azul-patio';

    const mutedClass = darkMode ? 'text-slate-400' : 'text-slate-600';

    if (user) {
        return (
            <div
                className={`w-full max-w-2xl mt-5 sm:mt-6 rounded-2xl sm:rounded-3xl border px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left ${surfaceClass}`}
            >
                <div className="flex items-center gap-3 min-w-0">
                    <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${darkMode
                                ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/25'
                                : 'bg-verde-hoja/15 text-verde-hoja'
                            }`}
                    >
                        <CheckCircle2 className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                        <p className="text-[14px] sm:text-[15px] font-extrabold truncate">
                            {user.full_name}
                        </p>
                        <p className={`text-[12.5px] truncate ${mutedClass}`}>
                            {user.email}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onLogout}
                    className={`w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border text-[13px] font-bold transition cursor-pointer shrink-0 touch-manipulation active:scale-[0.98] ${darkMode
                            ? 'border-white/15 text-slate-200 hover:border-red-400 hover:text-red-400'
                            : 'border-slate-200 text-slate-700 hover:border-red-500 hover:text-red-600'
                        }`}
                >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Cerrar sesión</span>
                </button>
            </div>
        );
    }

    return (
        <div
            className={`w-full max-w-2xl mt-5 sm:mt-6 rounded-2xl sm:rounded-3xl border p-4 sm:p-5 text-left ${surfaceClass}`}
        >
            {step === 'request' ? (
                <form onSubmit={handleRequestSubmit} className="space-y-3">
                    <p
                        className={`text-[13px] sm:text-[13.5px] font-bold text-center sm:text-left ${darkMode ? 'text-amarillo-mazorca' : 'text-azul-patio'
                            }`}
                    >
                        Verifica tu correo para votar y comentar
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                        <div className="relative">
                            <User
                                className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedClass}`}
                            />
                            <input
                                type="text"
                                required
                                autoComplete="name"
                                placeholder="Tu nombre completo"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className={`w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-full border-2 focus:outline-none text-base sm:text-[14.5px] transition ${inputClass}`}
                            />
                        </div>

                        <div className="relative">
                            <Mail
                                className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedClass}`}
                            />
                            <input
                                type="email"
                                required
                                autoComplete="email"
                                inputMode="email"
                                placeholder="tucorreo@ejemplo.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className={`w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-full border-2 focus:outline-none text-base sm:text-[14.5px] transition ${inputClass}`}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full min-h-[44px] px-6 py-2.5 rounded-full bg-verde-hoja hover:bg-verde-oscuro disabled:opacity-55 text-white font-bold text-[14.5px] shadow-sm transition cursor-pointer touch-manipulation active:scale-[0.98]"
                    >
                        {loading ? 'Enviando código...' : 'Enviar código de verificación'}
                    </button>
                </form>
            ) : (
                <form onSubmit={handleVerifySubmit} className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                            <p
                                className={`text-[13.5px] sm:text-[14px] font-extrabold ${darkMode ? 'text-white' : 'text-azul-patio'
                                    }`}
                            >
                                Ingresa el código de 6 dígitos
                            </p>
                            <p className={`text-[12.5px] break-all ${mutedClass}`}>
                                Enviado a <strong>{email.trim().toLowerCase()}</strong>
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={handleChangeEmail}
                            disabled={loading || resending}
                            className={`min-h-[34px] inline-flex items-center gap-1 text-[12.5px] font-bold underline underline-offset-4 cursor-pointer touch-manipulation disabled:opacity-50 ${darkMode
                                    ? 'text-slate-300 hover:text-amarillo-mazorca'
                                    : 'text-azul-patio hover:text-verde-hoja'
                                }`}
                        >
                            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                            <span>Cambiar correo</span>
                        </button>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                        <div className="relative flex-1">
                            <KeyRound
                                className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none ${mutedClass}`}
                            />
                            <input
                                type="text"
                                required
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                pattern="[0-9]{6}"
                                maxLength={6}
                                placeholder="000000"
                                value={code}
                                onChange={(e) =>
                                    setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                                }
                                className={`w-full min-h-[46px] pl-11 pr-4 py-2.5 rounded-full border-2 focus:outline-none text-base sm:text-[16px] font-extrabold tracking-[0.25em] text-center tabular-nums transition ${inputClass}`}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading || code.length !== 6}
                            className="w-full sm:w-auto min-h-[46px] px-7 py-2.5 rounded-full bg-azul-patio hover:opacity-90 disabled:opacity-50 text-white font-bold text-[14.5px] transition cursor-pointer shrink-0 touch-manipulation active:scale-[0.98]"
                        >
                            {loading ? 'Verificando...' : 'Verificar'}
                        </button>
                    </div>

                    {/* Bloque de reenvío con cooldown */}
                    <div
                        className={`pt-3 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${darkMode ? 'border-white/10' : 'border-slate-200'
                            }`}
                    >
                        <div
                            className={`flex items-start gap-2 text-[12px] sm:text-[12.5px] leading-snug ${mutedClass}`}
                        >
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 opacity-80" />
                            <span>
                                ¿No te llegó el correo? Revisa{' '}
                                <strong>Spam / Correo no deseado</strong> o solicita uno nuevo.
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={() => void sendOtp(true)}
                            disabled={resendCooldown > 0 || resending || loading}
                            className={`w-full sm:w-auto min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] sm:text-[13px] font-bold transition cursor-pointer shrink-0 touch-manipulation active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${darkMode
                                    ? 'bg-white/10 text-amarillo-mazorca hover:bg-white/15 ring-1 ring-white/10'
                                    : 'bg-slate-100 text-azul-patio hover:bg-slate-200'
                                }`}
                        >
                            <RefreshCw
                                className={`w-3.5 h-3.5 shrink-0 ${resending ? 'animate-spin' : ''
                                    }`}
                            />
                            <span>
                                {resending
                                    ? 'Reenviando...'
                                    : resendCooldown > 0
                                        ? `Reenviar en ${resendCooldown}s`
                                        : 'Volver a enviar'}
                            </span>
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}