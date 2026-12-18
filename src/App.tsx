import { useState, useEffect, useCallback } from 'react';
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
} from 'lucide-react';
import { FaInstagram } from 'react-icons/fa';
import type { RestaurantParticipant, CommentItem } from './types/festival';
import { AuthBar, type VerifiedUser } from './components/AuthBar';
import { ConfirmModal } from './components/ConfirmModal';
import logoFestival from './assets/Logo.png';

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
): { label: string; url: string }[] {
  const list: { label: string; url: string }[] = [];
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

export default function App() {
  const [restaurants, setRestaurants] = useState<RestaurantParticipant[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [loadingDB, setLoadingDB] = useState<boolean>(true);
  const [dbError, setDbError] = useState<string | null>(null);

  // Modo oscuro / claro persistente
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('fg_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    localStorage.setItem('fg_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const [user, setUser] = useState<VerifiedUser | null>(() => {
    const saved = localStorage.getItem('fg_session');
    return saved ? JSON.parse(saved) : null;
  });

  // Un solo voto activo por usuario en todo el festival
  const [votedParticipantId, setVotedParticipantId] = useState<number | null>(null);

  const [activeRestaurant, setActiveRestaurant] = useState<RestaurantParticipant | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loadingComments, setLoadingComments] = useState<boolean>(false);
  const [newComment, setNewComment] = useState<string>('');
  const [commentToDelete, setCommentToDelete] = useState<number | null>(null);
  const [voteAction, setVoteAction] = useState<{
    type: 'vote' | 'remove';
    restaurant: RestaurantParticipant;
  } | null>(null);
  const [busyAction, setBusyAction] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const showToast = (type: 'ok' | 'err', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchFestivalData = useCallback(async () => {
    try {
      setDbError(null);
      const query = user?.email ? `?voter=${encodeURIComponent(user.email)}` : '';
      const res = await fetch(`/api/festival-data${query}`);
      if (!res.ok) throw new Error('No se pudo conectar con /api/festival-data');

      const data = await res.json();
      setRestaurants(data.participants || []);
      setVotedParticipantId(data.votedParticipantId ?? null);
    } catch (err) {
      console.error(err);
      setDbError('No se pudo leer la base de datos. Verifica tu conexión o el servidor local.');
    } finally {
      setLoadingDB(false);
    }
  }, [user?.email]);

  useEffect(() => {
    fetchFestivalData();
  }, [fetchFestivalData]);

  const handleLoginSuccess = (verifiedUser: VerifiedUser) => {
    setUser(verifiedUser);
    localStorage.setItem('fg_session', JSON.stringify(verifiedUser));
  };

  const handleLogout = () => {
    setUser(null);
    setVotedParticipantId(null);
    localStorage.removeItem('fg_session');
    showToast('ok', 'Sesión cerrada correctamente.');
  };

  const openRestaurantDetail = async (restaurant: RestaurantParticipant) => {
    setActiveRestaurant(restaurant);
    setComments([]);
    setLoadingComments(true);

    try {
      const res = await fetch(`/api/comments?participantId=${restaurant.id}`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.comments || []);
      }
    } catch {
      showToast('err', 'Error cargando los comentarios.');
    } finally {
      setLoadingComments(false);
    }
  };

  const requestVote = (restaurant: RestaurantParticipant) => {
    if (!user) {
      showToast('err', 'Verifica tu correo con el código de 6 dígitos arriba antes de votar.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setVoteAction({ type: 'vote', restaurant });
  };

  const handleVote = async (restaurant: RestaurantParticipant) => {
    if (!user) return;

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

      await fetchFestivalData();
      if (activeRestaurant?.id === restaurant.id) {
        setActiveRestaurant((prev) =>
          prev ? { ...prev, votes_count: (prev.votes_count || 0) + 1 } : null
        );
      }
      setVoteAction(null);
      showToast('ok', `¡Voto registrado para ${restaurant.restaurant_name}!`);
    } catch (err: unknown) {
      showToast('err', err instanceof Error ? err.message : 'Error al votar');
    } finally {
      setBusyAction(false);
    }
  };

  const handleRemoveVote = async (restaurant: RestaurantParticipant) => {
    if (!user) return;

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

      await fetchFestivalData();
      if (activeRestaurant?.id === restaurant.id) {
        setActiveRestaurant((prev) =>
          prev ? { ...prev, votes_count: Math.max(0, (prev.votes_count || 1) - 1) } : null
        );
      }
      setVoteAction(null);
      showToast('ok', 'Tu voto ha sido eliminado. Ya puedes votar por otro restaurante.');
    } catch (err: unknown) {
      showToast('err', err instanceof Error ? err.message : 'Error al eliminar el voto');
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRestaurant) return;

    if (!user) {
      showToast('err', 'Verifica tu correo arriba para poder publicar comentarios.');
      return;
    }
    if (!newComment.trim()) {
      showToast('err', 'Escribe tu comentario antes de publicar.');
      return;
    }

    setBusyAction(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId: activeRestaurant.id,
          sessionToken: user.session_token,
          content: newComment.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo publicar el comentario');

      setComments((prev) => [data.comment, ...prev]);
      setNewComment('');
      showToast('ok', '¡Comentario publicado!');
    } catch (err: unknown) {
      showToast('err', err instanceof Error ? err.message : 'Error al comentar');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!user) return;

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
      if (!res.ok) throw new Error(data.error || 'No se pudo eliminar el comentario');

      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setCommentToDelete(null);
      showToast('ok', 'Comentario eliminado.');
    } catch (err: unknown) {
      showToast('err', err instanceof Error ? err.message : 'Error al eliminar el comentario');
    } finally {
      setBusyAction(false);
    }
  };

  const filteredRestaurants = restaurants
    .filter((r) => {
      const q = searchQuery.toLowerCase();
      return (
        r.restaurant_name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const comparison = a.restaurant_name.localeCompare(b.restaurant_name, 'es', {
        sensitivity: 'base',
      });
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const activeEmbedUrl = getInstagramEmbedUrl(activeRestaurant?.instagram_video_url);
  const activeLocations = activeRestaurant ? getRestaurantLocations(activeRestaurant) : [];

  // Paleta dinámica para Modo Claro / Modo Oscuro
  const theme = {
    page: darkMode
      ? 'bg-slate-950 text-slate-100'
      : 'bg-slate-50 text-slate-900',
    surface: darkMode
      ? 'bg-slate-900/80 border-slate-700/80 text-slate-100 backdrop-blur-xl'
      : 'bg-white border-slate-200/80 text-slate-900',
    surfaceSubtle: darkMode
      ? 'bg-slate-800/60 border-slate-700/80'
      : 'bg-slate-50 border-slate-200/80',
    title: darkMode ? 'text-white' : 'text-azul-patio',
    muted: darkMode ? 'text-slate-400' : 'text-slate-600',
    input: darkMode
      ? 'bg-slate-950/70 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-amarillo-mazorca'
      : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-azul-patio',
  };

  return (
    <div
      className={`min-h-screen relative overflow-x-hidden flex flex-col transition-colors duration-300 ${theme.page}`}
    >
      {/* Acentos ambientales sutiles */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -left-32 top-16 w-72 h-72 rounded-full blur-3xl ${darkMode ? 'bg-azul-patio/40' : 'bg-amarillo-mazorca/30'
          }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed -right-32 top-80 w-80 h-80 rounded-full blur-3xl ${darkMode ? 'bg-verde-hoja/20' : 'bg-verde-hoja/15'
          }`}
      />

      {/* Botón flotante superior para Modo Oscuro / Claro */}
      <div className="w-full max-w-6xl mx-auto px-4 pt-4 flex justify-end relative z-20">
        <button
          onClick={() => setDarkMode((prev) => !prev)}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-[13px] font-bold shadow-sm transition cursor-pointer ${darkMode
              ? 'bg-slate-900/90 border-slate-700 text-amarillo-mazorca hover:bg-slate-800 backdrop-blur-md'
              : 'bg-white border-slate-200 text-azul-patio hover:bg-slate-100'
            }`}
          aria-label="Cambiar tema"
        >
          <span className="inline-flex items-center gap-2">
            {darkMode ? (
              <>
                <Sun className="w-4 h-4" />
                Modo claro
              </>
            ) : (
              <>
                <Moon className="w-4 h-4" />
                Modo oscuro
              </>
            )}
          </span>
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl font-bold text-[14px] text-white text-center sm:text-left backdrop-blur-md transition ${toast.type === 'ok' ? 'bg-verde-hoja' : 'bg-red-600'
            }`}
        >
          {toast.msg}
        </div>
      )}

      {/* HEADER */}
      <header className="max-w-6xl mx-auto w-full px-4 pt-2 pb-8 flex flex-col items-center text-center relative z-10">
        <div
          className={`px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl transition ${darkMode
              ? 'bg-white/95 ring-1 ring-white/20 shadow-2xl shadow-black/40'
              : ''
            }`}
        >
          <img
            src={logoFestival}
            alt="Festival Gastronómico Los Patios 2026"
            className="h-[88px] sm:h-[115px] w-auto object-contain"
          />
        </div>

        <span className="inline-flex items-center gap-1.5 bg-amarillo-mazorca text-azul-patio font-bold text-[11px] sm:text-[12px] px-4 py-1.5 rounded-full uppercase tracking-[0.06em] mt-4 shadow-sm">
          <Star className="w-3.5 h-3.5 fill-current" />
          Votación Oficial del Público
        </span>

        <h1
          className={`text-[30px] sm:text-[42px] md:text-[56px] font-extrabold tracking-tight leading-[1.08] mt-4 ${darkMode
              ? 'bg-gradient-to-r from-white via-slate-100 to-amarillo-mazorca bg-clip-text text-transparent'
              : 'text-azul-patio'
            }`}
        >
          Restaurantes Inscritos
        </h1>

        <p className={`max-w-2xl mt-3 text-[15px] sm:text-[17px] leading-relaxed ${theme.muted}`}>
          Explora cada propuesta, mira su video oficial en Instagram, comparte tu opinión y apoya a tu favorito.
        </p>

        <AuthBar
          user={user}
          darkMode={darkMode}
          onLoginSuccess={handleLoginSuccess}
          onLogout={handleLogout}
          onNotify={showToast}
        />
      </header>

      {/* BUSCADOR Y ORDENADOR */}
      <section className="max-w-6xl mx-auto w-full px-4 mb-2 relative z-10">
        <div
          className={`rounded-3xl border p-3 sm:p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 ${theme.surface}`}
        >
          <div className="w-full sm:flex-1 relative">
            <Search
              className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none ${theme.muted}`}
            />
            <input
              type="search"
              placeholder="Buscar restaurante o descripción..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-11 pr-5 py-2.5 rounded-full border-2 focus:outline-none text-[15px] transition ${theme.input}`}
            />
          </div>

          <button
            onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
            className={`w-full sm:w-auto px-5 py-2.5 rounded-full border-2 font-bold text-[14px] transition cursor-pointer flex items-center justify-center gap-2 shrink-0 ${darkMode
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
      </section>

      {/* GRILLA DE RESTAURANTES */}
      <main className="max-w-6xl mx-auto w-full px-4 py-6 sm:py-8 flex-1 relative z-10">
        {loadingDB ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className={`h-96 rounded-3xl animate-pulse ${darkMode ? 'bg-slate-800' : 'bg-slate-200/70'
                  }`}
              />
            ))}
          </div>
        ) : dbError ? (
          <div className="text-center py-12 px-6 bg-red-500/10 border border-red-500/30 rounded-3xl">
            <p className="text-[17px] font-bold text-red-500">{dbError}</p>
            <button
              onClick={fetchFestivalData}
              className="mt-4 px-6 py-2.5 rounded-full bg-azul-patio text-white font-bold text-[14px] cursor-pointer"
            >
              Reintentar conexión
            </button>
          </div>
        ) : filteredRestaurants.length === 0 ? (
          <div className={`text-center py-16 rounded-3xl border ${theme.surface}`}>
            <p className={`text-[18px] font-bold ${theme.title}`}>
              No se encontraron restaurantes con esa búsqueda.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredRestaurants.map((rest) => {
              const isMyChoice = votedParticipantId === rest.id;
              const alreadyVotedOther = votedParticipantId !== null && !isMyChoice;
              const locations = getRestaurantLocations(rest);

              return (
                <article
                  key={rest.id}
                  className={`rounded-3xl overflow-hidden border transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1 hover:shadow-xl ${isMyChoice
                      ? 'border-verde-hoja ring-2 ring-verde-hoja/30'
                      : theme.surface
                    }`}
                >
                  <div>
                    <div
                      onClick={() => openRestaurantDetail(rest)}
                      className="relative aspect-[4/3] w-full bg-slate-900/10 overflow-hidden cursor-pointer flex items-center justify-center"
                    >
                      <img
                        src={rest.image_url}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-60"
                      />
                      <img
                        src={rest.image_url}
                        alt={rest.restaurant_name}
                        className="relative z-10 max-w-full max-h-full object-contain group-hover:scale-105 transition duration-300"
                      />

                      {rest.instagram_video_url && (
                        <span className="absolute top-3 right-3 z-20 inline-flex items-center gap-1 bg-white/95 text-azul-patio text-[11px] font-bold px-3 py-1 rounded-full shadow-sm">
                          <Play className="w-3 h-3 fill-current" />
                          Reel IG
                        </span>
                      )}

                      <span className="absolute bottom-3 right-3 z-20 bg-amarillo-mazorca text-azul-patio text-[13px] sm:text-[14px] font-extrabold px-3.5 py-1 rounded-full shadow-md">
                        {rest.price}
                      </span>
                    </div>

                    <div className="p-5 sm:p-6 pb-3">
                      <h3
                        onClick={() => openRestaurantDetail(rest)}
                        className={`text-[20px] sm:text-[22px] leading-snug font-extrabold transition cursor-pointer ${darkMode
                            ? 'text-white group-hover:text-amarillo-mazorca'
                            : 'text-azul-patio group-hover:text-verde-hoja'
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
                          className={`mt-2 inline-flex items-center gap-1.5 text-[13px] font-bold transition ${darkMode
                              ? 'text-verde-hoja hover:text-emerald-400'
                              : 'text-verde-hoja hover:text-verde-oscuro'
                            }`}
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>Ver ubicación en Maps</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : locations.length > 1 ? (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {locations.map((loc, idx) => (
                            <a
                              key={idx}
                              href={loc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[12px] font-bold transition ${darkMode
                                  ? 'bg-slate-800/80 border-slate-700 text-verde-hoja hover:border-verde-hoja hover:text-emerald-400'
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

                      <p className={`mt-2 text-[14px] sm:text-[14.5px] leading-relaxed line-clamp-2 ${theme.muted}`}>
                        {rest.description}
                      </p>

                      <button
                        onClick={() => openRestaurantDetail(rest)}
                        className={`mt-3 text-[13.5px] font-bold underline underline-offset-4 cursor-pointer transition ${darkMode
                            ? 'text-amarillo-mazorca hover:text-yellow-300'
                            : 'text-azul-patio hover:text-verde-hoja'
                          }`}
                      >
                        Ver video, detalles y comentarios →
                      </button>
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-3 flex flex-col gap-2">
                    {isMyChoice ? (
                      <div className="flex items-center gap-2">
                        <span className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-azul-patio text-white font-bold text-[14px] sm:text-[15px]">
                          Tu voto
                          <Check className="w-4 h-4" />
                        </span>
                        <button
                          onClick={() => setVoteAction({ type: 'remove', restaurant: rest })}
                          disabled={busyAction}
                          className="inline-flex items-center gap-1.5 py-2.5 px-4 rounded-full border-2 border-red-500 text-red-500 hover:bg-red-500 hover:text-white font-bold text-[13px] transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          Eliminar
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => requestVote(rest)}
                        disabled={alreadyVotedOther || busyAction}
                        className={`w-full py-3 px-5 rounded-full font-bold text-[14px] sm:text-[15px] transition cursor-pointer ${alreadyVotedOther
                            ? darkMode
                              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-verde-hoja hover:bg-verde-oscuro text-white shadow-sm'
                          }`}
                      >
                        {!user
                          ? 'Verifica tu correo para votar'
                          : alreadyVotedOther
                            ? 'Ya registraste tu voto'
                            : 'Votar por este restaurante'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* MODAL DETALLE COMPLETO (RESPONSIVE PARA CELULAR) */}
      {activeRestaurant && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
          onClick={() => setActiveRestaurant(null)}
        >
          <div
            className={`w-full max-w-4xl rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border max-h-[94vh] flex flex-col ${darkMode
                ? 'bg-slate-900 border-slate-700 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
              }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera compacta fija */}
            <div
              className={`px-4 py-3 sm:px-5 sm:py-4 border-b flex items-center justify-between gap-2 sm:gap-3 shrink-0 ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}
            >
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <h2 className={`text-[18px] sm:text-[24px] leading-tight font-extrabold truncate ${theme.title}`}>
                  {activeRestaurant.restaurant_name}
                </h2>
                <span className="shrink-0 bg-amarillo-mazorca text-azul-patio font-extrabold px-2.5 sm:px-3.5 py-0.5 sm:py-1 rounded-full text-[12px] sm:text-[14px]">
                  {activeRestaurant.price}
                </span>
              </div>

              <button
                onClick={() => setActiveRestaurant(null)}
                className={`shrink-0 font-bold w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center cursor-pointer transition ${darkMode
                    ? 'bg-slate-800 text-slate-200 hover:bg-amarillo-mazorca hover:text-azul-patio'
                    : 'bg-slate-100 text-azul-patio hover:bg-amarillo-mazorca'
                  }`}
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Contenido con scroll (menos padding en móvil) */}
            <div className="overflow-y-auto px-3 py-4 sm:p-7 space-y-5 sm:space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-start">
                <div className="md:col-span-5 relative aspect-[4/3] w-full bg-slate-900/15 rounded-2xl overflow-hidden flex items-center justify-center">
                  <img
                    src={activeRestaurant.image_url}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-60"
                  />
                  <img
                    src={activeRestaurant.image_url}
                    alt={activeRestaurant.restaurant_name}
                    className="relative z-10 max-w-full max-h-full object-contain"
                  />
                </div>

                <div className="md:col-span-7 flex flex-col justify-between gap-4 sm:gap-5">
                  <div>
                    <span className="inline-block text-[11px] font-bold uppercase tracking-[0.06em] text-verde-hoja mb-1">
                      Descripción del combo
                    </span>
                    <p className={`text-[14.5px] sm:text-[16.5px] leading-relaxed ${theme.muted}`}>
                      {activeRestaurant.description}
                    </p>
                  </div>

                  <div
                    className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${theme.surfaceSubtle}`}
                  >
                    <div>
                      <span className={`text-[11px] font-bold uppercase block ${theme.muted}`}>
                        Votación del festival
                      </span>
                      <span className={`text-[18px] sm:text-[20px] font-extrabold ${theme.title}`}>
                        {activeRestaurant.votes_count ?? 0} votos registrados
                      </span>
                    </div>

                    {votedParticipantId === activeRestaurant.id ? (
                      <button
                        onClick={() =>
                          setVoteAction({ type: 'remove', restaurant: activeRestaurant })
                        }
                        disabled={busyAction}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full border-2 border-red-500 text-red-500 hover:bg-red-500 hover:text-white font-bold text-[14px] cursor-pointer transition"
                      >
                        <Trash2 className="w-4 h-4" />
                        Eliminar mi voto
                      </button>
                    ) : (
                      <button
                        onClick={() => requestVote(activeRestaurant)}
                        disabled={votedParticipantId !== null || busyAction}
                        className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-verde-hoja hover:bg-verde-oscuro disabled:opacity-40 text-white font-bold text-[14px] cursor-pointer transition"
                      >
                        {!user
                          ? 'Verifica tu correo para votar'
                          : votedParticipantId !== null
                            ? 'Ya registraste tu voto'
                            : 'Votar por este restaurante'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Video oficial en Instagram */}
              {activeEmbedUrl && (
                <div
                  className={`border rounded-2xl sm:rounded-3xl p-2.5 sm:p-6 transition-colors ${darkMode
                      ? 'bg-gradient-to-b from-slate-800/80 to-slate-900/90 border-slate-700/80'
                      : 'bg-gradient-to-b from-slate-50 to-white border-slate-200'
                    }`}
                >
                  {/* Encabezado responsive */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 px-1">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 via-rose-500 to-fuchsia-600 text-white flex items-center justify-center shadow-lg shadow-rose-500/25 ring-1 ring-white/20 shrink-0">
                        <FaInstagram className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className={`text-[16px] sm:text-[18px] font-extrabold leading-tight ${theme.title}`}>
                          Video oficial en Instagram
                        </h3>
                        <p className={`text-[12px] sm:text-[12.5px] truncate ${theme.muted}`}>
                          Reel de {activeRestaurant.restaurant_name}
                        </p>
                      </div>
                    </div>

                    {activeRestaurant.instagram_video_url && (
                      <a
                        href={activeRestaurant.instagram_video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-full text-[13px] font-bold transition shadow-sm shrink-0 ${darkMode
                            ? 'bg-slate-700/80 text-white hover:bg-pink-600'
                            : 'bg-white border border-slate-200 text-azul-patio hover:border-pink-500 hover:text-pink-600'
                          }`}
                      >
                        <FaInstagram className="w-3.5 h-3.5" />
                        <span>Abrir en Instagram</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Contenedor del Reel: ancho completo en móvil, marco compacto en PC */}
                  <div className="flex justify-center">
                    <div
                      className={`w-full sm:max-w-[380px] rounded-2xl sm:rounded-[24px] overflow-hidden border p-0 sm:p-1.5 shadow-lg ${darkMode
                          ? 'bg-white border-white/15 shadow-black/40'
                          : 'bg-white border-slate-200 shadow-slate-300/50'
                        }`}
                    >
                      <iframe
                        src={activeEmbedUrl}
                        title={`Video de ${activeRestaurant.restaurant_name}`}
                        className="w-full h-[520px] sm:h-[600px] border-0 sm:rounded-[18px] block"
                        scrolling="no"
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
                    } justify-between gap-4 transition-colors ${darkMode
                      ? 'bg-gradient-to-r from-slate-800/80 to-slate-900/90 border-slate-700/80'
                      : 'bg-gradient-to-r from-slate-50 to-white border-slate-200'
                    }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-2xl bg-verde-hoja/15 text-verde-hoja flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className={`text-[16px] sm:text-[17px] font-extrabold leading-tight ${theme.title}`}>
                        {activeLocations.length > 1
                          ? 'Ubicaciones del restaurante'
                          : 'Ubicación del restaurante'}
                      </h3>
                      <p className={`text-[12.5px] sm:text-[13px] leading-snug ${theme.muted}`}>
                        {activeLocations.length > 1
                          ? 'Elige una sede para ver cómo llegar en Google Maps'
                          : `Cómo llegar a ${activeRestaurant.restaurant_name} en Google Maps`}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 w-full md:w-auto shrink-0">
                    {activeLocations.map((loc, idx) => (
                      <a
                        key={idx}
                        href={loc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-verde-hoja hover:bg-verde-oscuro text-white text-[13.5px] font-bold shadow-sm transition shrink-0"
                      >
                        <MapPin className="w-4 h-4 shrink-0" />
                        <span>
                          {activeLocations.length > 1 ? loc.label : 'Abrir en Google Maps'}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* COMENTARIOS */}
              <div className={`border-t pt-5 px-1 sm:px-0 ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                <h3 className={`text-[18px] sm:text-[19px] font-extrabold mb-4 ${theme.title}`}>
                  Comentarios ({comments.length})
                </h3>

                {user ? (
                  <form onSubmit={handleAddComment} className="space-y-3 mb-6">
                    <textarea
                      rows={3}
                      placeholder={`Escribe tu opinión como ${user.full_name}...`}
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      className={`w-full p-3.5 sm:p-4 rounded-2xl border-2 focus:outline-none text-[14.5px] sm:text-[15px] transition ${theme.input}`}
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={busyAction}
                        className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-azul-patio hover:opacity-90 text-white font-bold text-[14px] cursor-pointer transition"
                      >
                        Publicar comentario
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="p-4 rounded-2xl bg-amarillo-mazorca/15 border border-amarillo-mazorca/60 text-azul-patio font-bold text-[13.5px] sm:text-[14px] mb-5">
                    <span className={darkMode ? 'text-amarillo-mazorca' : 'text-azul-patio'}>
                      Verifica tu correo electrónico en la parte superior para poder publicar comentarios.
                    </span>
                  </div>
                )}

                {loadingComments ? (
                  <p className={`text-[14px] ${theme.muted}`}>Cargando comentarios...</p>
                ) : comments.length === 0 ? (
                  <p className={`text-[14px] ${theme.muted}`}>
                    Aún no hay comentarios. ¡Sé el primero en opinar!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {comments.map((c) => {
                      const isOwner =
                        user?.email &&
                        c.voter_identifier?.toLowerCase() === user.email.toLowerCase();

                      return (
                        <div
                          key={c.id}
                          className={`p-3.5 sm:p-4 rounded-2xl border ${theme.surfaceSubtle}`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`font-bold text-[13.5px] sm:text-[14px] truncate ${theme.title}`}>
                                {c.author_name}
                              </span>
                              <span className={`text-[11px] shrink-0 ${theme.muted}`}>
                                {new Date(c.created_at).toLocaleDateString('es-CO')}
                              </span>
                            </div>

                            {isOwner && (
                              <button
                                onClick={() => setCommentToDelete(c.id)}
                                disabled={busyAction}
                                className="shrink-0 inline-flex items-center gap-1 text-[12px] font-bold text-red-500 hover:text-red-400 hover:underline cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Eliminar
                              </button>
                            )}
                          </div>
                          <p className={`text-[14px] sm:text-[14.5px] leading-relaxed break-words ${theme.muted}`}>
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
            handleRemoveVote(voteAction.restaurant);
          }
        }}
      />

      {/* FOOTER */}
      <footer
        className={`py-6 px-4 text-center text-[12px] sm:text-[13px] border-t relative z-10 ${darkMode
            ? 'bg-slate-950 border-slate-800 text-slate-400'
            : 'bg-azul-patio border-azul-patio text-white'
          }`}
      >
        <p className="font-bold tracking-[0.02em]">
          © 2026 FESTIVAL GASTRONÓMICO LOS PATIOS — TODOS LOS DERECHOS RESERVADOS
        </p>
      </footer>
    </div>
  );
}