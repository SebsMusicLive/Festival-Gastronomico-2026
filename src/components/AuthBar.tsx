import { useState } from 'react';

export interface VerifiedUser {
    email: string;
    full_name: string;
    session_token: string;
}

interface AuthBarProps {
    user: VerifiedUser | null;
    darkMode: boolean;
    onLoginSuccess: (user: VerifiedUser) => void;
    onLogout: () => void;
    onNotify: (type: 'ok' | 'err', msg: string) => void;
}

export function AuthBar({ user, darkMode, onLoginSuccess, onLogout, onNotify }: AuthBarProps) {
    const [step, setStep] = useState<'email' | 'code'>('email');
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSendCode = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!fullName.trim() || !email.includes('@')) {
            onNotify('err', 'Escribe tu nombre completo y un correo válido.');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch('/api/auth/send-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName: fullName.trim(), email: email.trim() }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Error enviando código');

            // Si el correo ya estaba verificado, inicia sesión directo sin pedir código
            if (data.alreadyVerified && data.user) {
                onLoginSuccess(data.user);
                onNotify('ok', `¡Bienvenido de nuevo, ${data.user.full_name}! Tu correo ya estaba verificado.`);
                return;
            }

            setStep('code');
            onNotify('ok', '¡Te enviamos un código de 6 dígitos a tu correo!');
        } catch (err: unknown) {
            onNotify('err', err instanceof Error ? err.message : 'Error al enviar código');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyCode = async (e: React.FormEvent) => {
        e.preventDefault();
        if (code.trim().length < 6) {
            onNotify('err', 'Ingresa los 6 dígitos que llegaron a tu correo.');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch('/api/auth/verify-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    fullName: fullName.trim(),
                    email: email.trim(),
                    code: code.trim(),
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Código incorrecto');

            onLoginSuccess(data.user);
            setStep('email');
            setCode('');
            onNotify('ok', `¡Bienvenido, ${data.user.full_name}! Ya puedes votar y comentar.`);
        } catch (err: unknown) {
            onNotify('err', err instanceof Error ? err.message : 'Código inválido');
        } finally {
            setLoading(false);
        }
    };

    // Clases dinámicas según el modo claro / oscuro
    const cardClasses = darkMode
        ? 'bg-slate-900/75 border-slate-700/80 shadow-xl shadow-black/30 backdrop-blur-xl'
        : 'bg-white/90 border-slate-200 shadow-lg shadow-slate-200/60 backdrop-blur-xl';

    const inputClasses = darkMode
        ? 'bg-slate-950/70 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-amarillo-mazorca'
        : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-500 focus:border-azul-patio';

    const secondaryBtnClasses = darkMode
        ? 'border-slate-600 text-slate-200 hover:border-amarillo-mazorca hover:text-amarillo-mazorca'
        : 'border-azul-patio/30 text-azul-patio hover:border-azul-patio';

    // Estado 1: Usuario ya autenticado
    if (user) {
        return (
            <div
                className={`mt-7 w-full max-w-2xl border rounded-3xl px-6 py-4 flex flex-wrap items-center justify-between gap-4 transition-colors duration-300 ${darkMode
                        ? 'bg-slate-900/80 border-verde-hoja/50 shadow-xl shadow-black/30 backdrop-blur-xl'
                        : 'bg-white border-verde-hoja/60 shadow-md'
                    }`}
            >
                <div className="text-left">
                    <span
                        className={`inline-block text-[11px] font-bold px-3 py-0.5 rounded-full uppercase tracking-wider ${darkMode
                                ? 'bg-verde-hoja/20 text-emerald-300'
                                : 'bg-verde-hoja/15 text-verde-oscuro'
                            }`}
                    >
                        Votante Verificado ✓
                    </span>
                    <p className={`text-[18px] font-extrabold mt-1 ${darkMode ? 'text-white' : 'text-azul-patio'}`}>
                        {user.full_name}
                    </p>
                    <p className={`text-[13.5px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        {user.email}
                    </p>
                </div>

                <button
                    onClick={onLogout}
                    className={`px-5 py-2 rounded-full border-2 font-bold text-[13.5px] cursor-pointer transition ${secondaryBtnClasses}`}
                >
                    Cerrar sesión
                </button>
            </div>
        );
    }

    // Estado 2: Formulario de verificación (Paso 1 y Paso 2 mejorados)
    return (
        <div
            className={`mt-7 w-full max-w-3xl border rounded-3xl p-5 sm:p-6 text-left transition-colors duration-300 ${cardClasses}`}
        >
            {/* Encabezado */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5 min-w-0">
                    <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${step === 'code' ? 'bg-verde-hoja animate-pulse' : 'bg-amarillo-mazorca'
                            }`}
                    />
                    <p
                        className={`text-[13.5px] sm:text-[14px] font-bold leading-snug ${darkMode ? 'text-slate-200' : 'text-azul-patio'
                            }`}
                    >
                        {step === 'email' ? (
                            'Paso 1: Verifica tu correo para habilitar tu voto'
                        ) : (
                            <>
                                Paso 2: Ingresa el código enviado a{' '}
                                <span
                                    className={`font-extrabold underline decoration-amarillo-mazorca decoration-2 underline-offset-2 lowercase ${darkMode ? 'text-white' : 'text-azul-patio'
                                        }`}
                                >
                                    {email}
                                </span>
                            </>
                        )}
                    </p>
                </div>

                {step === 'code' && (
                    <button
                        type="button"
                        onClick={() => setStep('email')}
                        className={`text-[12.5px] font-bold underline underline-offset-2 cursor-pointer transition shrink-0 ${darkMode
                                ? 'text-slate-400 hover:text-amarillo-mazorca'
                                : 'text-slate-500 hover:text-azul-patio'
                            }`}
                    >
                        Cambiar correo
                    </button>
                )}
            </div>

            {step === 'email' ? (
                <form onSubmit={handleSendCode} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                        type="text"
                        placeholder="Tu nombre completo"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className={`w-full px-5 py-3 rounded-full border-2 focus:outline-none text-[15px] transition ${inputClasses}`}
                    />
                    <input
                        type="email"
                        placeholder="Tu correo electrónico"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`w-full px-5 py-3 rounded-full border-2 focus:outline-none text-[15px] transition ${inputClasses}`}
                    />
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 px-6 rounded-full bg-verde-hoja hover:bg-verde-oscuro disabled:opacity-50 text-white font-bold text-[15px] shadow-md shadow-verde-hoja/20 cursor-pointer transition"
                    >
                        {loading ? 'Enviando...' : 'Enviar código'}
                    </button>
                </form>
            ) : (
                <div className="space-y-3">
                    <form onSubmit={handleVerifyCode} className="flex flex-col sm:flex-row gap-3">
                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="Ej: 123456"
                            value={code}
                            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                            className={`flex-1 px-5 py-3 rounded-full border-2 text-center font-extrabold text-[19px] focus:outline-none transition placeholder:font-normal placeholder:text-[15px] placeholder:tracking-normal ${code ? 'tracking-[0.35em]' : ''
                                } ${inputClasses}`}
                        />
                        <button
                            type="submit"
                            disabled={loading || code.length < 6}
                            className="sm:w-auto w-full py-3 px-8 rounded-full bg-verde-hoja hover:bg-verde-oscuro disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-[15px] shadow-md shadow-verde-hoja/20 cursor-pointer transition shrink-0"
                        >
                            {loading ? 'Verificando...' : 'Confirmar código'}
                        </button>
                    </form>

                    <p className={`text-[12.5px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                        Si no lo ves en tu bandeja principal, revisa la carpeta de{' '}
                        <strong className={darkMode ? 'text-slate-300' : 'text-slate-700'}>
                            Spam o Promociones
                        </strong>
                        .
                    </p>
                </div>
            )}
        </div>
    );
}