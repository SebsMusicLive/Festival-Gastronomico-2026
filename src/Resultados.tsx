import { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Trophy,
    Medal,
    Award,
    Search,
    Sun,
    Moon,
    ArrowLeft,
    RefreshCw,
    Users,
    Store,
    Crown,
    X,
} from 'lucide-react';
import type { RestaurantParticipant } from './types/festival';
import logoFestival from './assets/Logo.png';

interface ThemePalette {
    page: string;
    surface: string;
    surfaceSubtle: string;
    title: string;
    muted: string;
    input: string;
}

const THEME: Record<'dark' | 'light', ThemePalette> = {
    dark: {
        page: 'bg-slate-950 text-slate-100',
        surface:
            'bg-slate-900/85 border-white/10 text-slate-100 backdrop-blur-xl',
        surfaceSubtle: 'bg-white/[0.04] border-white/10',
        title: 'text-white',
        muted: 'text-slate-400',
        input:
            'bg-slate-950/70 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-amarillo-mazorca',
    },
    light: {
        page: 'bg-slate-50 text-slate-900',
        surface: 'bg-white border-slate-200/80 text-slate-900',
        surfaceSubtle: 'bg-slate-50 border-slate-200/80',
        title: 'text-azul-patio',
        muted: 'text-slate-600',
        input:
            'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-azul-patio',
    },
};

function getInitialDarkMode(): boolean {
    try {
        const saved = localStorage.getItem('fg_theme');
        if (saved) return saved === 'dark';
        return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
        return false;
    }
}

function normalizeText(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

interface ResultadosProps {
    onBack?: () => void;
}

export default function Resultados({ onBack }: ResultadosProps) {
    const [restaurants, setRestaurants] = useState<RestaurantParticipant[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [darkMode, setDarkMode] = useState<boolean>(getInitialDarkMode);

    useEffect(() => {
        try {
            localStorage.setItem('fg_theme', darkMode ? 'dark' : 'light');
        } catch {
            // Ignorar si el almacenamiento está bloqueado
        }
    }, [darkMode]);

    const fetchResults = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/festival-data');
            if (!res.ok) throw new Error('No se pudieron cargar los resultados.');
            const data = await res.json();
            setRestaurants(data.participants || []);
        } catch (err) {
            console.error(err);
            setError(
                'No se pudieron obtener los resultados. Verifica tu conexión e intenta nuevamente.'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchResults();
    }, [fetchResults]);

    // Ordenados de mayor a menor cantidad de votos
    const rankedRestaurants = useMemo(() => {
        return [...restaurants].sort((a, b) => {
            const diff = (b.votes_count ?? 0) - (a.votes_count ?? 0);
            if (diff !== 0) return diff;
            return a.restaurant_name.localeCompare(b.restaurant_name, 'es', {
                sensitivity: 'base',
            });
        });
    }, [restaurants]);

    const totalVotes = useMemo(
        () =>
            rankedRestaurants.reduce(
                (sum, r) => sum + (Number(r.votes_count) || 0),
                0
            ),
        [rankedRestaurants]
    );

    const top3 = useMemo(() => rankedRestaurants.slice(0, 3), [rankedRestaurants]);

    const filteredRanked = useMemo(() => {
        const q = normalizeText(searchQuery.trim());
        if (!q) return rankedRestaurants;
        return rankedRestaurants.filter((r) =>
            normalizeText(r.restaurant_name).includes(q)
        );
    }, [rankedRestaurants, searchQuery]);

    const theme = THEME[darkMode ? 'dark' : 'light'];

    // Orden visual del podio en escritorio: [2do, 1ro, 3ro]
    const podiumOrder = [
        {
            place: 2,
            rest: top3[1],
            heightClass: 'md:mt-10',
            borderClass: darkMode
                ? 'border-slate-400/50 ring-1 ring-slate-400/20'
                : 'border-slate-300',
            badgeBg: 'bg-slate-200 text-slate-800',
            icon: <Medal className="w-5 h-5 text-slate-400 shrink-0" />,
            orderClass: 'order-2 md:order-1',
        },
        {
            place: 1,
            rest: top3[0],
            heightClass: 'md:mt-0',
            borderClass:
                'border-amarillo-mazorca ring-2 ring-amarillo-mazorca/40 shadow-xl shadow-amarillo-mazorca/15',
            badgeBg: 'bg-amarillo-mazorca text-azul-patio',
            icon: <Crown className="w-6 h-6 text-amarillo-mazorca shrink-0" />,
            orderClass: 'order-1 md:order-2',
        },
        {
            place: 3,
            rest: top3[2],
            heightClass: 'md:mt-14',
            borderClass: darkMode
                ? 'border-amber-600/50 ring-1 ring-amber-600/20'
                : 'border-amber-400/70',
            badgeBg: 'bg-amber-600 text-white',
            icon: <Award className="w-5 h-5 text-amber-500 shrink-0" />,
            orderClass: 'order-3 md:order-3',
        },
    ];

    return (
        <div
            className={`min-h-dvh relative overflow-x-clip flex flex-col transition-colors duration-300 ${theme.page}`}
        >
            {/* Acentos de fondo */}
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute -left-32 top-16 w-64 h-64 sm:w-72 sm:h-72 rounded-full blur-3xl ${darkMode ? 'bg-azul-patio/35' : 'bg-amarillo-mazorca/25'
                    }`}
            />
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute -right-32 top-80 w-64 h-64 sm:w-80 sm:h-80 rounded-full blur-3xl ${darkMode ? 'bg-verde-hoja/15' : 'bg-verde-hoja/15'
                    }`}
            />

            {/* Barra superior */}
            <div className="w-full max-w-6xl mx-auto px-3 sm:px-4 pt-3 sm:pt-4 flex items-center justify-between gap-2 relative z-20">
                {onBack ? (
                    <button
                        type="button"
                        onClick={onBack}
                        className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full border text-[13px] font-bold shadow-sm transition cursor-pointer touch-manipulation active:scale-[0.98] ${darkMode
                            ? 'bg-slate-900/90 border-white/10 text-white hover:bg-slate-800 backdrop-blur-md'
                            : 'bg-white border-slate-200 text-azul-patio hover:bg-slate-100'
                            }`}
                    >
                        <ArrowLeft className="w-4 h-4 shrink-0" />
                        <span>Volver</span>
                    </button>
                ) : (
                    <div />
                )}

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={fetchResults}
                        disabled={loading}
                        className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-[13px] font-bold shadow-sm transition cursor-pointer disabled:opacity-50 touch-manipulation active:scale-[0.98] ${darkMode
                            ? 'bg-slate-900/90 border-white/10 text-slate-200 hover:bg-slate-800 backdrop-blur-md'
                            : 'bg-white border-slate-200 text-azul-patio hover:bg-slate-100'
                            }`}
                        aria-label="Actualizar resultados"
                    >
                        <RefreshCw
                            className={`w-4 h-4 shrink-0 ${loading ? 'animate-spin' : ''}`}
                        />
                        <span className="hidden sm:inline">Actualizar</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setDarkMode((prev) => !prev)}
                        className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full border text-[13px] font-bold shadow-sm transition cursor-pointer touch-manipulation active:scale-[0.98] ${darkMode
                            ? 'bg-slate-900/90 border-white/10 text-amarillo-mazorca hover:bg-slate-800 backdrop-blur-md'
                            : 'bg-white border-slate-200 text-azul-patio hover:bg-slate-100'
                            }`}
                        aria-label={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                    >
                        {darkMode ? (
                            <>
                                <Sun className="w-4 h-4 shrink-0" />
                                <span className="hidden sm:inline">Modo claro</span>
                            </>
                        ) : (
                            <>
                                <Moon className="w-4 h-4 shrink-0" />
                                <span className="hidden sm:inline">Modo oscuro</span>
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* HEADER */}
            <header className="max-w-6xl mx-auto w-full px-3 sm:px-4 pt-2 pb-6 sm:pb-8 flex flex-col items-center text-center relative z-10">
                <div
                    className={`px-3.5 sm:px-5 py-2 sm:py-3 rounded-2xl transition ${darkMode
                        ? 'bg-white/95 ring-1 ring-white/20 shadow-2xl shadow-black/40'
                        : ''
                        }`}
                >
                    <img
                        src={logoFestival}
                        alt="Festival Gastronómico Los Patios 2026"
                        className="h-[68px] sm:h-[96px] w-auto object-contain"
                    />
                </div>

                <span className="inline-flex items-center gap-1.5 bg-amarillo-mazorca text-azul-patio font-bold text-[11px] sm:text-[12px] px-3.5 sm:px-4 py-1.5 rounded-full uppercase tracking-[0.06em] mt-4 shadow-sm">
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    Resultados Oficiales
                </span>

                <h1
                    className={`text-[28px] sm:text-[42px] md:text-[52px] font-extrabold tracking-tight leading-[1.1] mt-3 ${darkMode
                        ? 'bg-gradient-to-r from-white via-slate-100 to-amarillo-mazorca bg-clip-text text-transparent'
                        : 'text-azul-patio'
                        }`}
                >
                    Podio y Tabla de Posiciones
                </h1>

                {/* Estadísticas rápidas */}
                {!loading && !error && (
                    <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3 w-full max-w-2xl">
                        <div
                            className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col items-center ${theme.surface}`}
                        >
                            <Users
                                className={`w-5 h-5 mb-1 ${darkMode ? 'text-amarillo-mazorca' : 'text-azul-patio'
                                    }`}
                            />
                            <span
                                className={`text-[22px] sm:text-[26px] font-extrabold tabular-nums leading-none ${theme.title}`}
                            >
                                {totalVotes.toLocaleString('es-CO')}
                            </span>
                            <span className={`text-[11px] sm:text-[12px] font-bold mt-1 ${theme.muted}`}>
                                Votos totales
                            </span>
                        </div>

                        <div
                            className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col items-center ${theme.surface}`}
                        >
                            <Store
                                className={`w-5 h-5 mb-1 ${darkMode ? 'text-emerald-400' : 'text-verde-hoja'
                                    }`}
                            />
                            <span
                                className={`text-[22px] sm:text-[26px] font-extrabold tabular-nums leading-none ${theme.title}`}
                            >
                                {rankedRestaurants.length}
                            </span>
                            <span className={`text-[11px] sm:text-[12px] font-bold mt-1 ${theme.muted}`}>
                                Restaurantes
                            </span>
                        </div>

                        <div
                            className={`col-span-2 sm:col-span-1 rounded-2xl border p-3.5 sm:p-4 flex flex-col items-center ${theme.surface}`}
                        >
                            <Crown className="w-5 h-5 mb-1 text-amarillo-mazorca" />
                            <span
                                className={`text-[15px] sm:text-[16px] font-extrabold leading-tight truncate max-w-full ${theme.title}`}
                            >
                                {top3[0]?.restaurant_name || '—'}
                            </span>
                            <span className={`text-[11px] sm:text-[12px] font-bold mt-1 ${theme.muted}`}>
                                Líder actual
                            </span>
                        </div>
                    </div>
                )}
            </header>

            <main className="max-w-6xl mx-auto w-full px-3 sm:px-4 pb-10 flex-1 relative z-10 space-y-8 sm:space-y-10">
                {loading ? (
                    <div className="space-y-6 animate-pulse">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                            {[1, 2, 3].map((n) => (
                                <div
                                    key={n}
                                    className={`h-64 rounded-3xl border ${darkMode
                                        ? 'bg-slate-900 border-white/10'
                                        : 'bg-white border-slate-200'
                                        }`}
                                />
                            ))}
                        </div>
                        <div
                            className={`h-80 rounded-3xl border ${darkMode
                                ? 'bg-slate-900 border-white/10'
                                : 'bg-white border-slate-200'
                                }`}
                        />
                    </div>
                ) : error ? (
                    <div className="text-center py-10 px-5 bg-red-500/10 border border-red-500/30 rounded-3xl">
                        <p className="text-[16px] font-bold text-red-500">{error}</p>
                        <button
                            type="button"
                            onClick={fetchResults}
                            className="mt-4 min-h-[44px] px-6 py-2.5 rounded-full bg-azul-patio text-white font-bold text-[14px] cursor-pointer"
                        >
                            Reintentar
                        </button>
                    </div>
                ) : (
                    <>
                        {/* PODIO TOP 3 */}
                        {top3.length > 0 && (
                            <section aria-labelledby="podium-title">
                                <div className="flex items-center justify-center gap-2 mb-5 sm:mb-7">
                                    <Trophy className="w-5 h-5 text-amarillo-mazorca" />
                                    <h2
                                        id="podium-title"
                                        className={`text-[20px] sm:text-[26px] font-extrabold ${theme.title}`}
                                    >
                                        Podio Top 3 Más Votados
                                    </h2>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-end">
                                    {podiumOrder.map((slot) => {
                                        if (!slot.rest) return null;
                                        const votes = Number(slot.rest.votes_count) || 0;
                                        const percent =
                                            totalVotes > 0 ? (votes / totalVotes) * 100 : 0;

                                        return (
                                            <article
                                                key={slot.rest.id}
                                                className={`${slot.orderClass} ${slot.heightClass} rounded-3xl border p-4 sm:p-5 flex flex-col items-center text-center transition-transform duration-300 md:hover:-translate-y-1 ${theme.surface} ${slot.borderClass}`}
                                            >
                                                <div className="flex items-center justify-center gap-2 mb-3">
                                                    {slot.icon}
                                                    <span
                                                        className={`text-[12px] font-extrabold uppercase tracking-[0.06em] px-3 py-1 rounded-full ${slot.badgeBg}`}
                                                    >
                                                        {slot.place}.° Lugar
                                                    </span>
                                                </div>

                                                <div className="relative aspect-[4/3] w-full max-w-[220px] rounded-2xl overflow-hidden bg-slate-900/10 flex items-center justify-center mb-4">
                                                    <img
                                                        src={slot.rest.image_url}
                                                        alt=""
                                                        aria-hidden="true"
                                                        className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover blur-md scale-110 opacity-50"
                                                    />
                                                    <img
                                                        src={slot.rest.image_url}
                                                        alt={slot.rest.restaurant_name}
                                                        className="relative z-10 max-w-full max-h-full object-contain"
                                                    />
                                                </div>

                                                <h3
                                                    className={`text-[18px] sm:text-[20px] font-extrabold leading-snug break-words ${theme.title}`}
                                                >
                                                    {slot.rest.restaurant_name}
                                                </h3>

                                                <div className="mt-3 flex items-baseline gap-1.5">
                                                    <span
                                                        className={`text-[28px] sm:text-[32px] font-extrabold tabular-nums leading-none ${slot.place === 1
                                                            ? 'text-amarillo-mazorca'
                                                            : theme.title
                                                            }`}
                                                    >
                                                        {votes.toLocaleString('es-CO')}
                                                    </span>
                                                    <span className={`text-[13px] font-bold ${theme.muted}`}>
                                                        {votes === 1 ? 'voto' : 'votos'}
                                                    </span>
                                                </div>

                                                <span
                                                    className={`mt-1 text-[12px] font-bold tabular-nums ${darkMode ? 'text-emerald-400' : 'text-verde-hoja'
                                                        }`}
                                                >
                                                    {percent.toFixed(1)}% del total
                                                </span>
                                            </article>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                        {/* TABLA COMPLETA */}
                        <section
                            aria-labelledby="table-title"
                            className={`rounded-3xl border overflow-hidden shadow-sm ${theme.surface}`}
                        >
                            <div
                                className={`p-4 sm:p-6 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${darkMode ? 'border-white/10' : 'border-slate-200'
                                    }`}
                            >
                                <div>
                                    <h2
                                        id="table-title"
                                        className={`text-[19px] sm:text-[22px] font-extrabold ${theme.title}`}
                                    >
                                        Clasificación Completa
                                    </h2>
                                    <p className={`text-[13px] ${theme.muted}`}>
                                        Ordenada de mayor a menor votación
                                    </p>
                                </div>

                                <div className="relative w-full sm:w-72">
                                    <Search
                                        className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${theme.muted}`}
                                    />
                                    <input
                                        type="text"
                                        placeholder="Buscar restaurante..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className={`w-full min-h-[42px] pl-10 pr-9 py-2 rounded-full border-2 focus:outline-none text-[14px] transition ${theme.input}`}
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            aria-label="Limpiar búsqueda"
                                            className={`absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${darkMode
                                                ? 'text-slate-300 hover:bg-slate-800'
                                                : 'text-slate-500 hover:bg-slate-100'
                                                }`}
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr
                                            className={`text-[11.5px] sm:text-[12px] uppercase tracking-[0.05em] font-bold border-b ${darkMode
                                                ? 'bg-white/[0.03] border-white/10 text-slate-400'
                                                : 'bg-slate-50 border-slate-200 text-slate-500'
                                                }`}
                                        >
                                            <th className="py-3.5 px-4 sm:px-6 w-20 text-center">
                                                Pos.
                                            </th>
                                            <th className="py-3.5 px-4">Restaurante</th>
                                            <th className="py-3.5 px-4 text-right w-28">Votos</th>
                                            <th className="py-3.5 px-4 sm:px-6 w-48 hidden sm:table-cell">
                                                Participación
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody
                                        className={`divide-y ${darkMode ? 'divide-white/5' : 'divide-slate-100'
                                            }`}
                                    >
                                        {filteredRanked.map((rest) => {
                                            const realPosition =
                                                rankedRestaurants.findIndex((r) => r.id === rest.id) + 1;
                                            const votes = Number(rest.votes_count) || 0;
                                            const percent =
                                                totalVotes > 0 ? (votes / totalVotes) * 100 : 0;

                                            return (
                                                <tr
                                                    key={rest.id}
                                                    className={`transition-colors ${darkMode
                                                        ? 'hover:bg-white/[0.03]'
                                                        : 'hover:bg-slate-50/80'
                                                        }`}
                                                >
                                                    <td className="py-3.5 px-4 sm:px-6 text-center">
                                                        <span
                                                            className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-[13px] font-extrabold tabular-nums ${realPosition === 1
                                                                ? 'bg-amarillo-mazorca text-azul-patio'
                                                                : realPosition === 2
                                                                    ? 'bg-slate-300 text-slate-900'
                                                                    : realPosition === 3
                                                                        ? 'bg-amber-600 text-white'
                                                                        : darkMode
                                                                            ? 'bg-white/10 text-slate-300'
                                                                            : 'bg-slate-100 text-slate-600'
                                                                }`}
                                                        >
                                                            {realPosition}
                                                        </span>
                                                    </td>

                                                    <td className="py-3.5 px-4">
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            <img
                                                                src={rest.image_url}
                                                                alt={rest.restaurant_name}
                                                                className="w-10 h-10 rounded-xl object-cover shrink-0 bg-slate-900/10"
                                                            />
                                                            <div className="min-w-0">
                                                                <p
                                                                    className={`font-bold text-[14.5px] sm:text-[15.5px] truncate ${theme.title}`}
                                                                >
                                                                    {rest.restaurant_name}
                                                                </p>
                                                                <p
                                                                    className={`text-[12px] sm:hidden font-semibold tabular-nums ${darkMode
                                                                        ? 'text-emerald-400'
                                                                        : 'text-verde-hoja'
                                                                        }`}
                                                                >
                                                                    {percent.toFixed(1)}% del total
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="py-3.5 px-4 text-right">
                                                        <span
                                                            className={`text-[16px] sm:text-[18px] font-extrabold tabular-nums ${theme.title}`}
                                                        >
                                                            {votes.toLocaleString('es-CO')}
                                                        </span>
                                                    </td>

                                                    <td className="py-3.5 px-4 sm:px-6 hidden sm:table-cell">
                                                        <div className="flex items-center gap-3">
                                                            <div
                                                                className={`flex-1 h-2.5 rounded-full overflow-hidden ${darkMode ? 'bg-white/10' : 'bg-slate-200'
                                                                    }`}
                                                            >
                                                                <div
                                                                    className={`h-full rounded-full transition-all duration-500 ${realPosition === 1
                                                                        ? 'bg-amarillo-mazorca'
                                                                        : 'bg-verde-hoja'
                                                                        }`}
                                                                    style={{ width: `${Math.min(percent, 100)}%` }}
                                                                />
                                                            </div>
                                                            <span
                                                                className={`text-[12.5px] font-bold tabular-nums w-12 text-right ${theme.muted}`}
                                                            >
                                                                {percent.toFixed(1)}%
                                                            </span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}

                                        {filteredRanked.length === 0 && (
                                            <tr>
                                                <td
                                                    colSpan={4}
                                                    className={`py-10 text-center text-[14.5px] font-semibold ${theme.muted}`}
                                                >
                                                    No se encontraron restaurantes con ese nombre.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </>
                )}
            </main>

            {/* FOOTER */}
            <footer
                className={`pt-6 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-[11.5px] sm:text-[13px] border-t relative z-10 ${darkMode
                    ? 'bg-slate-950 border-white/10 text-slate-400'
                    : 'bg-azul-patio border-azul-patio text-white'
                    }`}
            >
                <p className="font-bold tracking-[0.02em]">
                    © 2026 FESTIVAL GASTRONÓMICO LOS PATIOS — TODOS LOS DERECHOS
                    RESERVADOS
                </p>
            </footer>
        </div>
    );
}