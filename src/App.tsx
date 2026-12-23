import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  memo,
  type FormEvent,
} from 'react';
import {
  Search,
  Sun,
  Moon,
  Play,
  X,
  Check,
  Trash2,
  ExternalLink,
  Star,
  MapPin,
  MessageSquare,
  Mail,
  Clock,
  Lock,
} from 'lucide-react';
import { FaInstagram } from 'react-icons/fa';
import type { RestaurantParticipant, CommentItem } from './types/festival';
import { AuthBar, type VerifiedUser } from './components/AuthBar';
import { ConfirmModal } from './components/ConfirmModal';
import logoFestival from './assets/Logo.png';

interface RestaurantLocation {
  label: string;
  url: string;
}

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

// Cierre automático hoy 23 de diciembre de 2026 a las 11:59:59 p. m. (hora Colombia GMT-5)
const FESTIVAL_END_TIME = new Date('2026-12-23T23:59:59-05:00').getTime();

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  finished: boolean;
}

function calculateTimeRemaining(): TimeRemaining {
  const diff = FESTIVAL_END_TIME - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, finished: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, finished: false };
}

function CountdownTimer({
  darkMode,
  votingClosed,
}: {
  darkMode: boolean;
  votingClosed: boolean;
}) {
  const [timeLeft, setTimeLeft] = useState<TimeRemaining>(
    calculateTimeRemaining
  );

  useEffect(() => {
    if (votingClosed) {
      setTimeLeft({
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        finished: true,
      });
      return;
    }

    const timer = window.setInterval(() => {
      const next = calculateTimeRemaining();
      setTimeLeft(next);
      if (next.finished) {
        window.clearInterval(timer);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [votingClosed]);

  const theme = THEME[darkMode ? 'dark' : 'light'];

  if (votingClosed || timeLeft.finished) {
    return (
      <div
        className={`mt-4 sm:mt-5 w-full max-w-md px-5 py-3.5 rounded-2xl border text-center shadow-sm flex items-center justify-center gap-2 ${darkMode
          ? 'bg-red-500/10 border-red-500/30 text-red-300'
          : 'bg-red-50 border-red-200 text-red-700'
          }`}
      >
        <Lock className="w-4 h-4 shrink-0" />
        <p className="text-[13.5px] sm:text-[14.5px] font-bold">
          Votaciones cerradas (23 dic — 11:59:59 p. m.)
        </p>
      </div>
    );
  }

  const items = [
    { label: 'Días', value: String(timeLeft.days).padStart(2, '0') },
    { label: 'Horas', value: String(timeLeft.hours).padStart(2, '0') },
    { label: 'Min', value: String(timeLeft.minutes).padStart(2, '0') },
    { label: 'Seg', value: String(timeLeft.seconds).padStart(2, '0') },
  ];

  return (
    <div
      className={`mt-4 sm:mt-5 w-full max-w-md rounded-2xl sm:rounded-3xl border px-3.5 py-3 sm:px-5 sm:py-4 shadow-sm ${theme.surface}`}
    >
      <div className="flex items-center justify-center gap-1.5 mb-2.5">
        <Clock
          className={`w-3.5 h-3.5 shrink-0 ${darkMode ? 'text-amarillo-mazorca' : 'text-azul-patio'
            }`}
        />
        <span
          className={`text-[11px] sm:text-[12px] font-bold uppercase tracking-[0.06em] ${theme.muted}`}
        >
          Las votaciones cierran en
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {items.map((item) => (
          <div
            key={item.label}
            className={`rounded-xl sm:rounded-2xl border py-2 sm:py-2.5 px-1 flex flex-col items-center justify-center ${theme.surfaceSubtle}`}
          >
            <span
              className={`text-[20px] sm:text-[26px] font-extrabold tabular-nums leading-none ${darkMode ? 'text-amarillo-mazorca' : 'text-azul-patio'
                }`}
            >
              {item.value}
            </span>
            <span
              className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] mt-1 ${theme.muted}`}
            >
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const COMMENT_DATE_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

function formatCommentDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : COMMENT_DATE_FORMATTER.format(date);
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function getInstagramEmbedUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (!parsed.hostname.includes('instagram.com')) return null;
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return cleanPath.endsWith('/embed')
      ? `https://www.instagram.com${cleanPath}/`
      : `https://www.instagram.com${cleanPath}/embed/`;
  } catch {
    return null;
  }
}

function getRestaurantLocations(
  rest: RestaurantParticipant
): RestaurantLocation[] {
  const list: RestaurantLocation[] = [];
  if (rest.maps_url?.trim()) {
    list.push({
      label: rest.maps_label_1?.trim() || 'Sede 1',
      url: rest.maps_url.trim(),
    });
  }
  if (rest.maps_url_2?.trim()) {
    list.push({
      label: rest.maps_label_2?.trim() || 'Sede 2',
      url: rest.maps_url_2.trim(),
    });
  }
  return list;
}

function getInitialDarkMode(): boolean {
  try {
    const saved = localStorage.getItem('fg_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}

function getInitialUser(): VerifiedUser | null {
  try {
    const saved = localStorage.getItem('fg_session');
    if (!saved) return null;
    const parsed = JSON.parse(saved) as Partial<VerifiedUser> | null;
    if (
      parsed &&
      typeof parsed.email === 'string' &&
      typeof parsed.session_token === 'string' &&
      typeof parsed.full_name === 'string'
    ) {
      return parsed as VerifiedUser;
    }
    return null;
  } catch {
    return null;
  }
}

interface RestaurantCardProps {
  rest: RestaurantParticipant;
  index: number;
  darkMode: boolean;
  isMyChoice: boolean;
  alreadyVotedOther: boolean;
  votingClosed: boolean;
  hasUser: boolean;
  busyAction: boolean;
  onOpenDetail: (id: number) => void;
  onRequestVote: (rest: RestaurantParticipant) => void;
  onRequestRemoveVote: (rest: RestaurantParticipant) => void;
}

const RestaurantCard = memo(function RestaurantCard({
  rest,
  index,
  darkMode,
  isMyChoice,
  alreadyVotedOther,
  votingClosed,
  hasUser,
  busyAction,
  onOpenDetail,
  onRequestVote,
  onRequestRemoveVote,
}: RestaurantCardProps) {
  const theme = THEME[darkMode ? 'dark' : 'light'];
  const locations = useMemo(() => getRestaurantLocations(rest), [rest]);

  return (
    <article
      className={`rounded-2xl sm:rounded-3xl overflow-hidden border h-full flex flex-col justify-between group transition-shadow duration-200 md:transition-all md:duration-300 md:hover:-translate-y-1 md:hover:shadow-xl ${isMyChoice
        ? 'border-verde-hoja ring-2 ring-verde-hoja/30'
        : theme.surface
        } ${darkMode && isMyChoice
          ? 'bg-slate-900/90'
          : !darkMode && isMyChoice
            ? 'bg-white'
            : ''
        }`}
    >
      <div>
        <div
          role="button"
          tabIndex={0}
          onClick={() => onOpenDetail(rest.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenDetail(rest.id);
            }
          }}
          className="relative aspect-[4/3] w-full bg-slate-900/10 overflow-hidden cursor-pointer flex items-center justify-center touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amarillo-mazorca"
          aria-label={`Ver detalles de ${rest.restaurant_name}`}
        >
          <img
            src={rest.image_url}
            alt=""
            aria-hidden="true"
            loading={index < 2 ? 'eager' : 'lazy'}
            decoding="async"
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover blur-md scale-110 opacity-55"
          />
          <img
            src={rest.image_url}
            alt={rest.restaurant_name}
            loading={index < 2 ? 'eager' : 'lazy'}
            decoding="async"
            className="relative z-10 max-w-full max-h-full object-contain transition-transform duration-300 md:group-hover:scale-105"
          />

          {rest.instagram_video_url && (
            <span className="absolute top-3 right-3 z-20 inline-flex items-center gap-1 bg-white/95 text-azul-patio text-[11px] font-bold px-2.5 sm:px-3 py-1 rounded-full shadow-sm">
              <Play className="w-3 h-3 fill-current" />
              Reel IG
            </span>
          )}

          <span className="absolute bottom-3 right-3 z-20 bg-amarillo-mazorca text-azul-patio text-[13px] sm:text-[14px] font-extrabold tabular-nums px-3.5 py-1 rounded-full shadow-md">
            {rest.price}
          </span>
        </div>

        <div className="p-4 sm:p-6 pb-3">
          <h3
            onClick={() => onOpenDetail(rest.id)}
            className={`text-[19px] sm:text-[22px] leading-snug font-extrabold transition-colors cursor-pointer break-words ${darkMode
              ? 'text-white md:group-hover:text-amarillo-mazorca'
              : 'text-azul-patio md:group-hover:text-verde-hoja'
              }`}
          >
            {rest.restaurant_name}
          </h3>

          {locations.length === 1 ? (
            <a
              href={locations[0].url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className={`mt-2 min-h-[36px] inline-flex items-center gap-1.5 text-[13px] font-bold transition-colors touch-manipulation ${darkMode
                ? 'text-emerald-400 hover:text-emerald-300'
                : 'text-verde-hoja hover:text-verde-oscuro'
                }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Ver ubicación en Maps</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          ) : locations.length > 1 ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {locations.map((loc, idx) => (
                <a
                  key={`${rest.id}-loc-${idx}`}
                  href={loc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className={`min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-full border text-[12px] font-bold transition-colors touch-manipulation active:scale-[0.98] ${darkMode
                    ? 'bg-white/[0.04] border-white/10 text-emerald-400 hover:border-emerald-400/50 hover:text-emerald-300'
                    : 'bg-slate-50 border-slate-200 text-verde-hoja hover:border-verde-hoja hover:text-verde-oscuro'
                    }`}
                >
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>{loc.label}</span>
                  <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                </a>
              ))}
            </div>
          ) : null}

          <p
            className={`mt-2 text-[14px] sm:text-[14.5px] leading-relaxed line-clamp-2 ${theme.muted}`}
          >
            {rest.description}
          </p>

          <button
            type="button"
            onClick={() => onOpenDetail(rest.id)}
            className={`mt-2.5 min-h-[36px] inline-flex items-center text-[13.5px] font-bold underline underline-offset-4 cursor-pointer transition-colors touch-manipulation ${darkMode
              ? 'text-amarillo-mazorca hover:text-yellow-300'
              : 'text-azul-patio hover:text-verde-hoja'
              }`}
          >
            Ver video, detalles y comentarios →
          </button>
        </div>
      </div>

      <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-2 flex flex-col gap-2">
        {isMyChoice ? (
          <div className="flex items-center gap-2">
            <span className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-azul-patio text-white font-bold text-[14px] sm:text-[15px]">
              Tu voto
              <Check className="w-4 h-4 shrink-0" />
            </span>
            {!votingClosed && (
              <button
                type="button"
                onClick={() => onRequestRemoveVote(rest)}
                disabled={busyAction}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full border-2 border-red-500 text-red-500 hover:bg-red-500 hover:text-white disabled:opacity-50 font-bold text-[13px] transition cursor-pointer touch-manipulation active:scale-[0.98]"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                Eliminar
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onRequestVote(rest)}
            disabled={votingClosed || alreadyVotedOther || busyAction}
            className={`w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 py-2.5 px-5 rounded-full font-bold text-[14px] sm:text-[15px] transition touch-manipulation active:scale-[0.98] ${votingClosed || alreadyVotedOther
              ? darkMode
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed active:scale-100'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed active:scale-100'
              : 'bg-verde-hoja hover:bg-verde-oscuro text-white shadow-sm cursor-pointer disabled:opacity-60'
              }`}
          >
            {votingClosed && <Lock className="w-4 h-4 shrink-0" />}
            <span>
              {votingClosed
                ? 'Votaciones cerradas'
                : !hasUser
                  ? 'Verifica tu correo para votar'
                  : alreadyVotedOther
                    ? 'Ya registraste tu voto'
                    : 'Votar por este restaurante'}
            </span>
          </button>
        )}
      </div>
    </article>
  );
});

export default function App() {
  const [restaurants, setRestaurants] = useState<RestaurantParticipant[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [loadingDB, setLoadingDB] = useState<boolean>(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(getInitialDarkMode);
  const [user, setUser] = useState<VerifiedUser | null>(getInitialUser);

  const [votingClosed, setVotingClosed] = useState<boolean>(
    () => Date.now() >= FESTIVAL_END_TIME
  );

  const [votedParticipantId, setVotedParticipantId] = useState<number | null>(
    null
  );

  const [activeRestaurantId, setActiveRestaurantId] = useState<number | null>(
    null
  );
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loadingComments, setLoadingComments] = useState<boolean>(false);
  const [newComment, setNewComment] = useState<string>('');
  const [commentToDelete, setCommentToDelete] = useState<number | null>(null);
  const [voteAction, setVoteAction] = useState<{
    type: 'vote' | 'remove';
    restaurant: RestaurantParticipant;
  } | null>(null);
  const [busyAction, setBusyAction] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );

  const toastTimerRef = useRef<number | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const commentsAbortRef = useRef<AbortController | null>(null);
  const festivalAbortRef = useRef<AbortController | null>(null);
  const closeNotifiedRef = useRef<boolean>(Date.now() >= FESTIVAL_END_TIME);

  useEffect(() => {
    try {
      localStorage.setItem('fg_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignorar si el navegador bloquea el almacenamiento local
    }
  }, [darkMode]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
      commentsAbortRef.current?.abort();
      festivalAbortRef.current?.abort();
    };
  }, []);

  const showToast = useCallback((type: 'ok' | 'err', msg: string) => {
    setToast({ type, msg });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4000);
  }, []);

  const closeVotingNow = useCallback(() => {
    setVotingClosed(true);
    setVoteAction(null);
    if (!closeNotifiedRef.current) {
      closeNotifiedRef.current = true;
      showToast(
        'err',
        'Las votaciones se cerraron automáticamente a las 11:59:59 p. m.'
      );
    }
  }, [showToast]);

  // Bloqueo automático a las 8:35:00 a. m. + verificación al volver a la pestaña
  useEffect(() => {
    if (votingClosed) return;

    const checkAndClose = () => {
      if (Date.now() >= FESTIVAL_END_TIME) {
        closeVotingNow();
        return true;
      }
      return false;
    };

    if (checkAndClose()) return;

    const remaining = Math.min(
      Math.max(0, FESTIVAL_END_TIME - Date.now()),
      2147483647
    );

    const timer = window.setTimeout(() => {
      checkAndClose();
    }, remaining);

    const handleVisibilityOrFocus = () => {
      checkAndClose();
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [votingClosed, closeVotingNow]);

  const fetchFestivalData = useCallback(async () => {
    festivalAbortRef.current?.abort();
    const controller = new AbortController();
    festivalAbortRef.current = controller;

    try {
      setDbError(null);
      const query = user?.email ? `?voter=${encodeURIComponent(user.email)}` : '';
      const res = await fetch(`/api/festival-data${query}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error('No se pudo conectar con /api/festival-data');

      const data = await res.json();
      if (controller.signal.aborted) return;
      setRestaurants(data.participants || []);
      setVotedParticipantId(data.votedParticipantId ?? null);
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error(err);
      setDbError(
        'No se pudo leer la base de datos. Verifica tu conexión e intenta nuevamente.'
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoadingDB(false);
      }
    }
  }, [user?.email]);

  useEffect(() => {
    fetchFestivalData();
  }, [fetchFestivalData]);

  const handleLoginSuccess = useCallback((verifiedUser: VerifiedUser) => {
    setUser(verifiedUser);
    try {
      localStorage.setItem('fg_session', JSON.stringify(verifiedUser));
    } catch {
      // Ignorar si el almacenamiento local está bloqueado
    }
  }, []);

  const handleLogout = useCallback(() => {
    setUser(null);
    setVotedParticipantId(null);
    try {
      localStorage.removeItem('fg_session');
    } catch {
      // Ignorar
    }
    showToast('ok', 'Sesión cerrada correctamente.');
  }, [showToast]);

  const closeRestaurantDetail = useCallback(() => {
    commentsAbortRef.current?.abort();
    setActiveRestaurantId(null);
    setLoadingComments(false);
    setNewComment('');
  }, []);

  const handleGoToVerify = useCallback(() => {
    closeRestaurantDetail();
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      scrollTimerRef.current = null;
    }, 80);
  }, [closeRestaurantDetail]);

  const openRestaurantDetail = useCallback(
    async (restaurantId: number) => {
      commentsAbortRef.current?.abort();
      const controller = new AbortController();
      commentsAbortRef.current = controller;

      setActiveRestaurantId(restaurantId);
      setComments([]);
      setNewComment('');
      setLoadingComments(true);

      try {
        const res = await fetch(`/api/comments?participantId=${restaurantId}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('Error al cargar comentarios');
        const data = await res.json();
        if (!controller.signal.aborted) {
          setComments(data.comments || []);
        }
      } catch {
        if (!controller.signal.aborted) {
          showToast('err', 'Error cargando los comentarios.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingComments(false);
        }
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (activeRestaurantId === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeRestaurantId]);

  useEffect(() => {
    if (
      activeRestaurantId === null ||
      commentToDelete !== null ||
      voteAction !== null
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeRestaurantDetail();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeRestaurantId, commentToDelete, voteAction, closeRestaurantDetail]);

  const requestVote = useCallback(
    (restaurant: RestaurantParticipant) => {
      if (votingClosed || Date.now() >= FESTIVAL_END_TIME) {
        closeVotingNow();
        return;
      }
      if (!user) {
        showToast(
          'err',
          'Verifica tu correo con el código de 6 dígitos arriba antes de votar.'
        );
        handleGoToVerify();
        return;
      }
      setVoteAction({ type: 'vote', restaurant });
    },
    [votingClosed, closeVotingNow, user, showToast, handleGoToVerify]
  );

  const requestRemoveVote = useCallback(
    (restaurant: RestaurantParticipant) => {
      if (votingClosed || Date.now() >= FESTIVAL_END_TIME) {
        closeVotingNow();
        return;
      }
      setVoteAction({ type: 'remove', restaurant });
    },
    [votingClosed, closeVotingNow]
  );

  const handleVote = useCallback(
    async (restaurant: RestaurantParticipant) => {
      if (votingClosed || Date.now() >= FESTIVAL_END_TIME) {
        closeVotingNow();
        return;
      }
      if (!user || busyAction) return;

      setBusyAction(true);
      try {
        const res = await fetch('/api/vote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            participantId: restaurant.id,
            sessionToken: user.session_token,
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No se pudo registrar el voto');

        setVotedParticipantId(restaurant.id);
        setVoteAction(null);
        await fetchFestivalData();
        showToast('ok', `¡Voto registrado para ${restaurant.restaurant_name}!`);
      } catch (err: unknown) {
        showToast('err', err instanceof Error ? err.message : 'Error al votar');
      } finally {
        setBusyAction(false);
      }
    },
    [votingClosed, closeVotingNow, user, busyAction, fetchFestivalData, showToast]
  );

  const handleRemoveVote = useCallback(async () => {
    if (votingClosed || Date.now() >= FESTIVAL_END_TIME) {
      closeVotingNow();
      return;
    }
    if (!user || busyAction) return;

    setBusyAction(true);
    try {
      const res = await fetch('/api/vote', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionToken: user.session_token,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo eliminar el voto');

      setVotedParticipantId(null);
      setVoteAction(null);
      await fetchFestivalData();
      showToast(
        'ok',
        'Tu voto ha sido eliminado. Ya puedes votar por otro restaurante.'
      );
    } catch (err: unknown) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'Error al eliminar el voto'
      );
    } finally {
      setBusyAction(false);
    }
  }, [votingClosed, closeVotingNow, user, busyAction, fetchFestivalData, showToast]);

  const handleAddComment = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (activeRestaurantId === null || busyAction) return;

      if (!user) {
        showToast(
          'err',
          'Verifica tu correo arriba para poder publicar comentarios.'
        );
        return;
      }

      const trimmed = newComment.trim();
      if (!trimmed) {
        showToast('err', 'Escribe tu comentario antes de publicar.');
        return;
      }

      setBusyAction(true);
      try {
        const res = await fetch('/api/comments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            participantId: activeRestaurantId,
            sessionToken: user.session_token,
            content: trimmed,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'No se pudo publicar el comentario');
        }

        setComments((prev) => [data.comment, ...prev]);
        setNewComment('');
        showToast('ok', '¡Comentario publicado!');
      } catch (err: unknown) {
        showToast('err', err instanceof Error ? err.message : 'Error al comentar');
      } finally {
        setBusyAction(false);
      }
    },
    [activeRestaurantId, busyAction, user, newComment, showToast]
  );

  const handleDeleteComment = useCallback(
    async (commentId: number) => {
      if (!user || busyAction) return;

      setBusyAction(true);
      try {
        const res = await fetch('/api/comments', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            commentId,
            sessionToken: user.session_token,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'No se pudo eliminar el comentario');
        }

        setComments((prev) => prev.filter((c) => c.id !== commentId));
        setCommentToDelete(null);
        showToast('ok', 'Comentario eliminado.');
      } catch (err: unknown) {
        showToast(
          'err',
          err instanceof Error ? err.message : 'Error al eliminar el comentario'
        );
      } finally {
        setBusyAction(false);
      }
    },
    [user, busyAction, showToast]
  );

  const filteredRestaurants = useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    const filtered = q
      ? restaurants.filter(
        (r) =>
          normalizeText(r.restaurant_name).includes(q) ||
          normalizeText(r.description).includes(q)
      )
      : [...restaurants];

    filtered.sort((a, b) => {
      const comparison = a.restaurant_name.localeCompare(
        b.restaurant_name,
        'es',
        { sensitivity: 'base' }
      );
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [restaurants, searchQuery, sortOrder]);

  const activeRestaurant = useMemo(
    () =>
      activeRestaurantId === null
        ? null
        : (restaurants.find((r) => r.id === activeRestaurantId) ?? null),
    [restaurants, activeRestaurantId]
  );

  const activeEmbedUrl = useMemo(
    () => getInstagramEmbedUrl(activeRestaurant?.instagram_video_url),
    [activeRestaurant?.instagram_video_url]
  );

  const activeLocations = useMemo(
    () => (activeRestaurant ? getRestaurantLocations(activeRestaurant) : []),
    [activeRestaurant]
  );

  const normalizedUserEmail = user?.email?.toLowerCase() ?? null;
  const theme = THEME[darkMode ? 'dark' : 'light'];

  return (
    <div
      className={`min-h-dvh relative overflow-x-clip flex flex-col transition-colors duration-300 ${theme.page}`}
    >
      {/* Acentos ambientales absolutos */}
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

      {/* Botón superior para Modo Oscuro / Claro */}
      <div className="w-full max-w-6xl mx-auto px-3 sm:px-4 pt-3 sm:pt-4 flex justify-end relative z-20">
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
              <span>Modo claro</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 shrink-0" />
              <span>Modo oscuro</span>
            </>
          )}
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-none fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl font-bold text-[14px] text-white text-center sm:text-left backdrop-blur-md ${toast.type === 'ok' ? 'bg-verde-hoja' : 'bg-red-600'
            }`}
        >
          {toast.msg}
        </div>
      )}

      {/* HEADER */}
      <header className="max-w-6xl mx-auto w-full px-3 sm:px-4 pt-1 pb-6 sm:pb-8 flex flex-col items-center text-center relative z-10">
        <div
          className={`px-3.5 sm:px-5 py-2 sm:py-3 rounded-2xl transition ${darkMode
            ? 'bg-white/95 ring-1 ring-white/20 shadow-2xl shadow-black/40'
            : ''
            }`}
        >
          <img
            src={logoFestival}
            alt="Festival Gastronómico Los Patios 2026"
            loading="eager"
            decoding="async"
            className="h-[74px] sm:h-[112px] w-auto object-contain"
          />
        </div>

        <span
          className={`inline-flex items-center gap-1.5 font-bold text-[11px] sm:text-[12px] px-3.5 sm:px-4 py-1.5 rounded-full uppercase tracking-[0.06em] mt-3.5 sm:mt-4 shadow-sm ${votingClosed
            ? 'bg-red-600 text-white'
            : 'bg-amarillo-mazorca text-azul-patio'
            }`}
        >
          {votingClosed ? (
            <>
              <Lock className="w-3.5 h-3.5 shrink-0" />
              Votaciones Cerradas
            </>
          ) : (
            <>
              <Star className="w-3.5 h-3.5 fill-current shrink-0" />
              Votación Oficial del Público
            </>
          )}
        </span>

        <h1
          className={`text-[28px] sm:text-[42px] md:text-[56px] font-extrabold tracking-tight leading-[1.1] mt-3 sm:mt-4 ${darkMode
            ? 'bg-gradient-to-r from-white via-slate-100 to-amarillo-mazorca bg-clip-text text-transparent'
            : 'text-azul-patio'
            }`}
        >
          Restaurantes Inscritos
        </h1>

        <p
          className={`max-w-2xl mt-2.5 sm:mt-3 text-[14.5px] sm:text-[17px] leading-relaxed px-1 ${theme.muted}`}
        >
          Explora cada propuesta, mira su video oficial en Instagram, comparte tu
          opinión y apoya a tu favorito.
        </p>

        {/* CUENTA REGRESIVA / AVISO DE CIERRE */}
        <CountdownTimer darkMode={darkMode} votingClosed={votingClosed} />

        <AuthBar
          user={user}
          darkMode={darkMode}
          onLoginSuccess={handleLoginSuccess}
          onLogout={handleLogout}
          onNotify={showToast}
        />
      </header>

      {/* BUSCADOR Y ORDENADOR */}
      <section className="max-w-6xl mx-auto w-full px-3 sm:px-4 mb-1 sm:mb-2 relative z-10">
        <div
          className={`rounded-2xl sm:rounded-3xl border p-2.5 sm:p-4 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 ${theme.surface}`}
        >
          <div className="w-full sm:flex-1 relative">
            <label htmlFor="restaurant-search" className="sr-only">
              Buscar restaurante o descripción
            </label>
            <Search
              className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none ${theme.muted}`}
            />
            <input
              id="restaurant-search"
              type="text"
              inputMode="search"
              enterKeyHint="search"
              placeholder="Buscar restaurante o combo..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full min-h-[44px] pl-11 pr-11 py-2.5 rounded-full border-2 focus:outline-none text-base sm:text-[15px] transition ${theme.input}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition touch-manipulation ${darkMode
                  ? 'text-slate-300 hover:bg-slate-800'
                  : 'text-slate-500 hover:bg-slate-100'
                  }`}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            {!loadingDB && !dbError && (
              <span
                className={`px-3 text-[12.5px] sm:text-[13px] font-bold whitespace-nowrap ${theme.muted}`}
              >
                {filteredRestaurants.length}{' '}
                {filteredRestaurants.length === 1 ? 'resultado' : 'restaurantes'}
              </span>
            )}

            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
              }
              className={`min-h-[44px] px-4 sm:px-5 py-2.5 rounded-full border-2 font-bold text-[13.5px] sm:text-[14px] transition cursor-pointer flex items-center justify-center gap-2 shrink-0 touch-manipulation active:scale-[0.98] ${darkMode
                ? 'bg-slate-800 border-slate-700 text-white hover:border-amarillo-mazorca'
                : 'bg-white border-slate-200 text-azul-patio hover:border-azul-patio'
                }`}
            >
              <span>Ordenar:</span>
              <span className="bg-amarillo-mazorca text-azul-patio px-2.5 py-0.5 rounded-full text-[12px]">
                {sortOrder === 'asc' ? 'A → Z' : 'Z → A'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* GRILLA DE RESTAURANTES */}
      <main className="max-w-6xl mx-auto w-full px-3 sm:px-4 py-5 sm:py-8 flex-1 relative z-10">
        {loadingDB ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className={`rounded-2xl sm:rounded-3xl overflow-hidden border animate-pulse ${darkMode
                  ? 'bg-slate-900 border-white/10'
                  : 'bg-white border-slate-200'
                  }`}
              >
                <div
                  className={`aspect-[4/3] w-full ${darkMode ? 'bg-slate-800' : 'bg-slate-200/80'
                    }`}
                />
                <div className="p-4 sm:p-6 space-y-3">
                  <div
                    className={`h-6 w-2/3 rounded-lg ${darkMode ? 'bg-slate-800' : 'bg-slate-200'
                      }`}
                  />
                  <div
                    className={`h-4 w-full rounded-lg ${darkMode ? 'bg-slate-800' : 'bg-slate-200'
                      }`}
                  />
                  <div
                    className={`h-11 w-full rounded-full mt-4 ${darkMode ? 'bg-slate-800' : 'bg-slate-200'
                      }`}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : dbError ? (
          <div className="text-center py-10 px-5 bg-red-500/10 border border-red-500/30 rounded-2xl sm:rounded-3xl">
            <p className="text-[16px] sm:text-[17px] font-bold text-red-500">
              {dbError}
            </p>
            <button
              type="button"
              onClick={fetchFestivalData}
              className="mt-4 min-h-[44px] px-6 py-2.5 rounded-full bg-azul-patio text-white font-bold text-[14px] cursor-pointer touch-manipulation"
            >
              Reintentar conexión
            </button>
          </div>
        ) : filteredRestaurants.length === 0 ? (
          <div
            className={`text-center py-14 px-5 rounded-2xl sm:rounded-3xl border ${theme.surface}`}
          >
            <p className={`text-[17px] sm:text-[18px] font-bold ${theme.title}`}>
              No se encontraron restaurantes con esa búsqueda.
            </p>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 min-h-[44px] px-6 py-2.5 rounded-full bg-amarillo-mazorca text-azul-patio font-bold text-[14px] cursor-pointer touch-manipulation"
              >
                Ver todos los restaurantes
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredRestaurants.map((rest, index) => {
              const isMyChoice = votedParticipantId === rest.id;
              const alreadyVotedOther =
                votedParticipantId !== null && !isMyChoice;

              return (
                <RestaurantCard
                  key={rest.id}
                  rest={rest}
                  index={index}
                  darkMode={darkMode}
                  isMyChoice={isMyChoice}
                  alreadyVotedOther={alreadyVotedOther}
                  votingClosed={votingClosed}
                  hasUser={Boolean(user)}
                  busyAction={busyAction}
                  onOpenDetail={openRestaurantDetail}
                  onRequestVote={requestVote}
                  onRequestRemoveVote={requestRemoveVote}
                />
              );
            })}
          </div>
        )}
      </main>

      {/* MODAL DETALLE COMPLETO (BOTTOM SHEET EN CELULAR) */}
      {activeRestaurant && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={closeRestaurantDetail}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="restaurant-modal-title"
            className={`w-full sm:max-w-4xl rounded-t-[28px] sm:rounded-3xl overflow-hidden shadow-2xl border-t border-x sm:border max-h-[92dvh] flex flex-col pb-[env(safe-area-inset-bottom)] ${darkMode
              ? 'bg-slate-900 border-white/10 text-slate-100'
              : 'bg-white border-slate-200 text-slate-900'
              }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Indicador visual de sheet en móvil */}
            <div
              aria-hidden="true"
              className={`sm:hidden flex justify-center pt-2.5 pb-1 shrink-0 ${darkMode ? 'bg-slate-900/95' : 'bg-white/95'
                }`}
            >
              <span
                className={`w-10 h-1 rounded-full ${darkMode ? 'bg-white/20' : 'bg-slate-300'
                  }`}
              />
            </div>

            {/* Cabecera compacta en dos niveles */}
            <div
              className={`px-4 py-3 sm:px-6 sm:py-4 border-b flex items-start justify-between gap-3 shrink-0 backdrop-blur-md ${darkMode
                ? 'bg-slate-900/95 border-white/10'
                : 'bg-white/95 border-slate-200'
                }`}
            >
              <div className="min-w-0 flex-1">
                <h2
                  id="restaurant-modal-title"
                  className={`text-[19px] sm:text-[24px] leading-tight font-extrabold tracking-tight line-clamp-2 break-words ${theme.title}`}
                >
                  {activeRestaurant.restaurant_name}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center bg-amarillo-mazorca text-azul-patio font-extrabold tabular-nums px-2.5 py-0.5 rounded-full text-[12px] sm:text-[13px] shadow-sm">
                    {activeRestaurant.price}
                  </span>
                  <span
                    className={`text-[11.5px] sm:text-[12px] font-semibold ${theme.muted}`}
                  >
                    Combo oficial del festival
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={closeRestaurantDetail}
                className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition touch-manipulation active:scale-95 ${darkMode
                  ? 'bg-white/10 text-slate-200 ring-1 ring-white/10 hover:bg-amarillo-mazorca hover:text-azul-patio'
                  : 'bg-slate-100 text-azul-patio hover:bg-amarillo-mazorca'
                  }`}
                aria-label="Cerrar ventana"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido con scroll independiente */}
            <div className="overflow-y-auto overscroll-contain px-4 pt-4 pb-8 sm:p-7 space-y-5 sm:space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-start">
                <div className="md:col-span-5 relative aspect-[4/3] w-full bg-slate-900/15 rounded-2xl overflow-hidden flex items-center justify-center ring-1 ring-white/10">
                  <img
                    src={activeRestaurant.image_url}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover blur-md scale-110 opacity-55"
                  />
                  <img
                    src={activeRestaurant.image_url}
                    alt={activeRestaurant.restaurant_name}
                    decoding="async"
                    className="relative z-10 max-w-full max-h-full object-contain"
                  />
                </div>

                <div className="md:col-span-7 flex flex-col justify-between gap-4 sm:gap-5">
                  <div>
                    <span
                      className={`inline-block text-[11px] font-bold uppercase tracking-[0.06em] mb-1.5 ${darkMode ? 'text-emerald-400' : 'text-verde-hoja'
                        }`}
                    >
                      Descripción del combo
                    </span>
                    <p
                      className={`text-[14.5px] sm:text-[16.5px] leading-relaxed break-words ${theme.muted}`}
                    >
                      {activeRestaurant.description}
                    </p>
                  </div>

                  <div
                    className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${theme.surfaceSubtle}`}
                  >
                    <div>
                      <span
                        className={`text-[11px] font-bold uppercase tracking-[0.05em] block ${theme.muted}`}
                      >
                        Votación del festival
                      </span>
                      <span
                        className={`text-[14px] sm:text-[15px] font-bold leading-snug block mt-0.5 ${theme.title}`}
                      >
                        {votingClosed
                          ? 'Votaciones cerradas. Resultados disponibles muy pronto'
                          : 'Resultados disponibles al finalizar el festival gastronómico'}
                      </span>
                    </div>

                    {votedParticipantId === activeRestaurant.id ? (
                      votingClosed ? (
                        <span className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-azul-patio text-white font-bold text-[14px]">
                          Tu voto
                          <Check className="w-4 h-4 shrink-0" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => requestRemoveVote(activeRestaurant)}
                          disabled={busyAction}
                          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full border-2 border-red-500 text-red-500 hover:bg-red-500 hover:text-white disabled:opacity-50 font-bold text-[14px] cursor-pointer transition touch-manipulation active:scale-[0.98]"
                        >
                          <Trash2 className="w-4 h-4 shrink-0" />
                          Eliminar mi voto
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => requestVote(activeRestaurant)}
                        disabled={
                          votingClosed ||
                          votedParticipantId !== null ||
                          busyAction
                        }
                        className={`w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-full font-bold text-[14px] transition touch-manipulation active:scale-[0.98] ${votingClosed || votedParticipantId !== null
                          ? darkMode
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed active:scale-100'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed active:scale-100'
                          : 'bg-verde-hoja hover:bg-verde-oscuro disabled:opacity-40 text-white shadow-md shadow-verde-hoja/20 cursor-pointer'
                          }`}
                      >
                        {votingClosed && <Lock className="w-4 h-4 shrink-0" />}
                        <span>
                          {votingClosed
                            ? 'Votaciones cerradas'
                            : !user
                              ? 'Verifica tu correo para votar'
                              : votedParticipantId !== null
                                ? 'Ya registraste tu voto'
                                : 'Votar por este restaurante'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Video oficial en Instagram */}
              {activeEmbedUrl && (
                <div
                  className={`border rounded-2xl sm:rounded-3xl p-3 sm:p-5 transition-colors ${theme.surfaceSubtle}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5 px-1">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-400 via-rose-500 to-fuchsia-600 text-white flex items-center justify-center shadow-lg shadow-rose-500/25 ring-1 ring-white/20 shrink-0">
                        <FaInstagram className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <h3
                          className={`text-[15.5px] sm:text-[17px] font-extrabold leading-tight ${theme.title}`}
                        >
                          Video oficial en Instagram
                        </h3>
                        <p
                          className={`text-[12px] sm:text-[12.5px] truncate ${theme.muted}`}
                        >
                          Reel de {activeRestaurant.restaurant_name}
                        </p>
                      </div>
                    </div>

                    {activeRestaurant.instagram_video_url && (
                      <a
                        href={activeRestaurant.instagram_video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`w-full sm:w-auto min-h-[42px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-bold transition shadow-sm shrink-0 touch-manipulation active:scale-[0.98] ${darkMode
                          ? 'bg-white/10 text-white ring-1 ring-white/10 hover:bg-pink-600 hover:ring-pink-500'
                          : 'bg-white border border-slate-200 text-azul-patio hover:border-pink-500 hover:text-pink-600'
                          }`}
                      >
                        <FaInstagram className="w-3.5 h-3.5 shrink-0" />
                        <span>Abrir en Instagram</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    )}
                  </div>

                  {/* Marco limpio y altura completa para no cortar "Ver más en Instagram" */}
                  <div className="flex justify-center">
                    <div
                      className={`w-full sm:max-w-[380px] rounded-2xl overflow-hidden bg-white ${darkMode
                        ? 'ring-1 ring-white/15 shadow-xl shadow-black/40'
                        : 'ring-1 ring-slate-200 shadow-lg shadow-slate-300/50'
                        }`}
                    >
                      <iframe
                        src={activeEmbedUrl}
                        title={`Video de ${activeRestaurant.restaurant_name}`}
                        className="w-full h-[600px] sm:h-[640px] border-0 block bg-white"
                        style={{ colorScheme: 'light' }}
                        scrolling="auto"
                        allowFullScreen
                        loading="lazy"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Ubicación(es) en Google Maps */}
              {activeLocations.length > 0 && (
                <div
                  className={`border rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex flex-col ${activeLocations.length > 1
                    ? 'md:flex-row md:items-center'
                    : 'sm:flex-row sm:items-center'
                    } justify-between gap-4 transition-colors ${theme.surfaceSubtle}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${darkMode
                        ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/25'
                        : 'bg-verde-hoja/12 text-verde-hoja'
                        }`}
                    >
                      <MapPin className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3
                        className={`text-[15.5px] sm:text-[17px] font-extrabold leading-tight ${theme.title}`}
                      >
                        {activeLocations.length > 1
                          ? 'Ubicaciones del restaurante'
                          : 'Ubicación del restaurante'}
                      </h3>
                      <p
                        className={`text-[12.5px] sm:text-[13px] leading-snug mt-0.5 ${theme.muted}`}
                      >
                        {activeLocations.length > 1
                          ? 'Elige una sede para abrir la ruta'
                          : 'Abre la ruta directa en Google Maps'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 w-full md:w-auto shrink-0">
                    {activeLocations.map((loc, idx) => (
                      <a
                        key={`modal-loc-${idx}`}
                        href={loc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-verde-hoja hover:bg-verde-oscuro text-white text-[13.5px] font-bold shadow-md shadow-verde-hoja/25 transition shrink-0 touch-manipulation active:scale-[0.98]"
                      >
                        <MapPin className="w-4 h-4 shrink-0" />
                        <span>
                          {activeLocations.length > 1
                            ? loc.label
                            : 'Abrir en Google Maps'}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* COMENTARIOS */}
              <div
                className={`border-t pt-5 ${darkMode ? 'border-white/10' : 'border-slate-200'
                  }`}
              >
                <div className="flex items-center gap-2.5 mb-4">
                  <h3
                    className={`text-[18px] sm:text-[19px] font-extrabold ${theme.title}`}
                  >
                    Comentarios
                  </h3>
                  <span
                    className={`text-[12px] font-bold tabular-nums px-2.5 py-0.5 rounded-full ${darkMode
                      ? 'bg-white/10 text-slate-300'
                      : 'bg-slate-100 text-slate-600'
                      }`}
                  >
                    {comments.length}
                  </span>
                </div>

                {user ? (
                  <form onSubmit={handleAddComment} className="space-y-3 mb-6">
                    <textarea
                      rows={3}
                      placeholder={`Escribe tu opinión como ${user.full_name}...`}
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      className={`w-full p-3.5 sm:p-4 rounded-2xl border-2 focus:outline-none text-base sm:text-[15px] transition resize-y ${theme.input}`}
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={busyAction}
                        className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full bg-azul-patio hover:opacity-90 disabled:opacity-50 text-white font-bold text-[14px] cursor-pointer transition touch-manipulation active:scale-[0.98]"
                      >
                        Publicar comentario
                      </button>
                    </div>
                  </form>
                ) : (
                  <div
                    className={`p-4 rounded-2xl border mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${darkMode
                      ? 'bg-amber-400/10 border-amber-400/25'
                      : 'bg-amarillo-mazorca/15 border-amarillo-mazorca/50'
                      }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${darkMode
                          ? 'bg-amber-400/15 text-amber-300'
                          : 'bg-amarillo-mazorca/30 text-azul-patio'
                          }`}
                      >
                        <Mail className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-[14px] font-bold leading-snug ${darkMode ? 'text-amber-200' : 'text-azul-patio'
                            }`}
                        >
                          Verifica tu correo para comentar
                        </p>
                        <p
                          className={`text-[12.5px] leading-snug mt-0.5 ${darkMode ? 'text-amber-100/75' : 'text-slate-600'
                            }`}
                        >
                          Cierra esta vista y valida tu correo en la parte superior.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoToVerify}
                      className={`w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-full text-[13px] font-bold transition cursor-pointer shrink-0 touch-manipulation active:scale-[0.98] ${darkMode
                        ? 'bg-amarillo-mazorca text-azul-patio hover:bg-yellow-300'
                        : 'bg-azul-patio text-white hover:opacity-90'
                        }`}
                    >
                      Ir a verificar
                    </button>
                  </div>
                )}

                {loadingComments ? (
                  <div className="space-y-2.5 animate-pulse">
                    {[1, 2].map((n) => (
                      <div
                        key={n}
                        className={`h-20 rounded-2xl ${darkMode ? 'bg-white/[0.05]' : 'bg-slate-100'
                          }`}
                      />
                    ))}
                  </div>
                ) : comments.length === 0 ? (
                  <div
                    className={`rounded-2xl border border-dashed py-7 px-4 text-center flex flex-col items-center gap-2 ${darkMode
                      ? 'border-white/15 bg-white/[0.02] text-slate-400'
                      : 'border-slate-300 bg-slate-50/70 text-slate-500'
                      }`}
                  >
                    <MessageSquare className="w-6 h-6 opacity-60" />
                    <p className="text-[14px] font-semibold">
                      Aún no hay comentarios. ¡Sé el primero en opinar!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {comments.map((c) => {
                      const isOwner =
                        normalizedUserEmail !== null &&
                        c.voter_identifier?.toLowerCase() === normalizedUserEmail;
                      const formattedDate = formatCommentDate(c.created_at);

                      return (
                        <div
                          key={c.id}
                          className={`p-3.5 sm:p-4 rounded-2xl border ${theme.surfaceSubtle}`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`font-bold text-[13.5px] sm:text-[14px] truncate ${theme.title}`}
                              >
                                {c.author_name}
                              </span>
                              {formattedDate && (
                                <span
                                  className={`text-[11px] shrink-0 ${theme.muted}`}
                                >
                                  {formattedDate}
                                </span>
                              )}
                            </div>

                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => setCommentToDelete(c.id)}
                                disabled={busyAction}
                                className="shrink-0 min-h-[36px] inline-flex items-center gap-1 px-2 text-[12px] font-bold text-red-500 hover:text-red-400 hover:underline disabled:opacity-50 cursor-pointer touch-manipulation"
                              >
                                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                Eliminar
                              </button>
                            )}
                          </div>
                          <p
                            className={`text-[14px] sm:text-[14.5px] leading-relaxed break-words ${theme.muted}`}
                          >
                            {c.content}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMAR ELIMINACIÓN DE COMENTARIO */}
      <ConfirmModal
        isOpen={commentToDelete !== null}
        variant="danger"
        title="¿Eliminar comentario?"
        description="Esta acción no se puede deshacer. Tu comentario se borrará de forma permanente."
        confirmText="Sí, eliminar"
        loading={busyAction}
        darkMode={darkMode}
        onCancel={() => setCommentToDelete(null)}
        onConfirm={() => {
          if (commentToDelete !== null) {
            handleDeleteComment(commentToDelete);
          }
        }}
      />

      {/* MODAL CONFIRMAR VOTO / ELIMINAR VOTO */}
      <ConfirmModal
        isOpen={voteAction !== null}
        variant={voteAction?.type === 'vote' ? 'success' : 'danger'}
        title={
          voteAction?.type === 'vote'
            ? '¿Confirmar tu voto?'
            : '¿Eliminar tu voto?'
        }
        description={
          voteAction?.type === 'vote'
            ? `Vas a registrar tu único voto del festival para "${voteAction.restaurant.restaurant_name}". Podrás cambiarlo más adelante si lo necesitas.`
            : `Se quitará tu voto de "${voteAction?.restaurant.restaurant_name}" y podrás elegir otro restaurante.`
        }
        confirmText={voteAction?.type === 'vote' ? 'Sí, votar' : 'Sí, eliminar'}
        loading={busyAction}
        darkMode={darkMode}
        onCancel={() => setVoteAction(null)}
        onConfirm={() => {
          if (!voteAction) return;
          if (voteAction.type === 'vote') {
            handleVote(voteAction.restaurant);
          } else {
            handleRemoveVote();
          }
        }}
      />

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