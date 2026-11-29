// src/views/ProfileView.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Settings,
  Plus,
  Star,
  MapPin,
  ShieldCheck,
  Pencil,
  Check,
  X,
  Phone,
  Building2,
  User as UserIcon,
  Trash2,
  MessageSquareQuote,
} from 'lucide-react';
import type { Apartment, SellerReview, UserProfile } from '../types/rentio';
import type { AccentTheme } from '../hooks/useAccentTheme';
import { MONTEVIDEO_NEIGHBORHOODS } from '../data/mockData';
import { supabase } from '../lib/supabaseClient';
import { fetchProfileReviews } from '../services/rentioService';
import { AptCard } from '../components/AptCard';
import { SettingsModal } from '../components/SettingsModal';
import { PublishAptView } from '../views/PublishAptView';

interface ProfileViewProps {
  user: UserProfile;
  userApartments: Apartment[];
  isDark: boolean;
  onToggleTheme: () => void;
  accent?: AccentTheme;
  onChangeAccent?: (accent: AccentTheme) => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void | Promise<void>;
  onToggleSellerMode: (enabled: boolean) => void | Promise<void>;
  onLogout: () => void;
  onCreateApartment: (newApt: Apartment) => void | Promise<void>;
  onOpenDetails: (id: string) => void;
  onNavigatePublish?: () => void;
}

const AvatarFallbackStatic: React.FC<{ sizeClass?: string }> = ({
  sizeClass = 'w-24 h-24 sm:w-28 sm:h-28',
}) => (
  <div
    aria-hidden="true"
    className={`${sizeClass} rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center ring-4 ring-white dark:ring-slate-900 shadow-lg text-slate-400 dark:text-slate-500`}
  >
    <UserIcon className="w-10 h-10 sm:w-12 sm:h-12 stroke-[1.75]" />
  </div>
);

const StarRow: React.FC<{ rating: number }> = ({ rating }) => {
  const filledCount = Math.round(Math.min(5, Math.max(0, rating)));
  return (
    <div
      className="inline-flex items-center gap-0.5 text-amber-500 dark:text-amber-400"
      aria-label={`${rating.toFixed(1)} de 5 estrellas`}
    >
      {[1, 2, 3, 4, 5].map((starIndex) => (
        <Star
          key={starIndex}
          className={`w-3.5 h-3.5 ${
            starIndex <= filledCount ? 'fill-current' : 'opacity-25'
          }`}
        />
      ))}
    </div>
  );
};

async function fileToCompactDataUrl(file: File, maxSize = 400): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('No se pudo leer la imagen'));
    reader.onerror = () => reject(new Error('Error leyendo el archivo'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Imagen no válida'));
    el.src = rawDataUrl;
  });

  const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawDataUrl;

  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  userApartments,
  isDark,
  onToggleTheme,
  accent = 'blue',
  onChangeAccent,
  onUpdateProfile,
  onToggleSellerMode,
  onLogout,
  onCreateApartment,
  onOpenDetails,
  onNavigatePublish,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRemovingPhoto, setIsRemovingPhoto] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [reviews, setReviews] = useState<SellerReview[]>(user.reviews ?? []);
  const [reviewsRating, setReviewsRating] = useState<number>(user.rating ?? 5.0);
  const [reviewsCount, setReviewsCount] = useState<number>(
    user.reviewsCount ?? user.reviews?.length ?? 0
  );
  const [loadingReviews, setLoadingReviews] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [draftName, setDraftName] = useState(user.name);
  const [draftNeighborhood, setDraftNeighborhood] = useState(user.neighborhood);
  const [draftPhone, setDraftPhone] = useState(user.phone ?? '');
  const [draftBio, setDraftBio] = useState(user.bio);
  const [draftAvatar, setDraftAvatar] = useState(user.avatar ?? '');

  // Cargar perfil desde `profiles`
  useEffect(() => {
    if (!user.id) return;
    let active = true;

    supabase
      .from('profiles')
      .select(
        'name, email, avatar, bio, neighborhood, phone, is_seller_mode, verified, rating, reviews_count'
      )
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active || error || !data) return;
        void onUpdateProfile({
          name: data.name ?? user.name,
          avatar: data.avatar ?? '',
          phone: data.phone ?? '',
          neighborhood: data.neighborhood ?? 'Pocitos',
          bio: data.bio ?? '',
          isSellerMode:
            typeof data.is_seller_mode === 'boolean'
              ? data.is_seller_mode
              : user.isSellerMode,
          rating: typeof data.rating === 'number' ? data.rating : user.rating,
          reviewsCount:
            typeof data.reviews_count === 'number'
              ? data.reviews_count
              : user.reviewsCount,
        });
      });

    return () => {
      active = false;
    };
  }, [user.id]);

  // Cargar reseñas del usuario desde Supabase (`profile_reviews`)
  useEffect(() => {
    if (!user.id) return;
    let active = true;

    setLoadingReviews(true);
    fetchProfileReviews(user.id)
      .then(({ reviews: loadedReviews, averageRating, totalCount }) => {
        if (!active) return;
        setReviews(loadedReviews);
        if (totalCount > 0) {
          setReviewsRating(averageRating);
          setReviewsCount(totalCount);
        } else {
          setReviewsRating(user.rating ?? 5.0);
          setReviewsCount(0);
        }
      })
      .finally(() => {
        if (active) setLoadingReviews(false);
      });

    return () => {
      active = false;
    };
  }, [user.id, user.rating]);

  useEffect(() => {
    setImgError(false);
    if (!isEditing) {
      setDraftName(user.name);
      setDraftNeighborhood(user.neighborhood);
      setDraftPhone(user.phone ?? '');
      setDraftBio(user.bio);
      setDraftAvatar(user.avatar ?? '');
    }
  }, [user, isEditing]);

  const handleOpenPublishRoute = () => {
    if (onNavigatePublish) {
      onNavigatePublish();
      return;
    }
    setPublishOpen(true);
  };

  const handleStartEdit = () => {
    setImgError(false);
    setSaveError(null);
    setDraftName(user.name);
    setDraftNeighborhood(user.neighborhood);
    setDraftPhone(user.phone ?? '');
    setDraftBio(user.bio);
    setDraftAvatar(user.avatar ?? '');
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setImgError(false);
    setSaveError(null);
    setIsEditing(false);
  };

  const handlePickDevicePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setSaveError(null);
    try {
      const compactUrl = await fileToCompactDataUrl(file);
      setImgError(false);
      setDraftAvatar(compactUrl);
    } catch {
      setSaveError('No se pudo procesar la imagen seleccionada.');
    }
  };

  const handleDeleteAvatarFromSupabase = async () => {
    if (isRemovingPhoto) return;
    setIsRemovingPhoto(true);
    setSaveError(null);

    try {
      if (user.id) {
        const { error } = await supabase.from('profiles').upsert(
          {
            id: user.id,
            name: draftName.trim() || user.name,
            avatar: null,
          },
          { onConflict: 'id' }
        );
        if (error) {
          setSaveError(`Supabase: ${error.message}`);
          return;
        }
      }

      setDraftAvatar('');
      setImgError(false);
      await onUpdateProfile({ avatar: '' });
    } finally {
      setIsRemovingPhoto(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) return;

    setIsSaving(true);
    setSaveError(null);

    try {
      const cleanAvatar = draftAvatar.trim();
      const payload = {
        name: draftName.trim(),
        neighborhood: draftNeighborhood,
        phone: draftPhone.trim(),
        bio: draftBio.trim(),
        avatar: cleanAvatar,
      };

      if (user.id) {
        const { error } = await supabase.from('profiles').upsert(
          {
            id: user.id,
            name: payload.name,
            avatar: cleanAvatar || null,
            bio: payload.bio || null,
            neighborhood: payload.neighborhood || null,
            phone: payload.phone || null,
          },
          { onConflict: 'id' }
        );
        if (error) {
          setSaveError(`Supabase: ${error.message}`);
          return;
        }
      }

      await onUpdateProfile(payload);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const activeAvatarSrc = isEditing
    ? draftAvatar.trim()
    : (user.avatar ?? '').trim();
  const showAvatarFallback = !activeAvatarSrc || imgError;


  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 6);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header flotante: sin degradado arriba de todo, degradado extendido al scrollear */}
      <header className="sticky top-0 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 pt-3 pb-8 flex items-center justify-between gap-4 transition-colors duration-300">
        {/* Capa de degradado: 100% arriba -> 0% abajo; visible solo al scrollear */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-full bg-gradient-to-b from-slate-50 via-slate-50/55 to-transparent dark:from-slate-950 dark:via-slate-950/55 dark:to-transparent backdrop-blur-md [mask-image:linear-gradient(to_bottom,black_45%,transparent_100%)] transition-opacity duration-300 ${
            isScrolled ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div className="relative z-10">
          {/* <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent transition-colors duration-300">
            Comunidad · Rentio
          </span> */}
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Perfil
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Configuración"
          className="relative z-10 p-3 rounded-full border border-slate-200/80 dark:border-slate-700/80 bg-white/85 dark:bg-slate-800/80 text-accent hover:bg-accent-soft active:scale-95 transition-all duration-200 shadow-2xs cursor-pointer"
        >
          <Settings className="w-5 h-5 transition-transform duration-300 hover:rotate-45" />
        </button>
      </header>

      {/* 1. Información personal arriba (editable) */}
      <section className="animate-rentio-card rounded-[32px] border border-slate-200/75 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl overflow-hidden shadow-[0_12px_36px_rgb(15,23,42,0.05)] dark:shadow-[0_16px_38px_rgb(0,0,0,0.32)]">
        <div
          className="relative h-28 sm:h-36 w-full transition-colors duration-500"
          style={{
            background:
              'linear-gradient(135deg, var(--accent) 0%, var(--accent-soft) 100%)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
        </div>

        <form onSubmit={handleSaveEdit} className="px-5 sm:px-7 pb-6">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handlePickDevicePhoto(e)}
            className="hidden"
          />

          <div className="relative -mt-12 sm:-mt-14 mb-4 flex flex-wrap items-end justify-between gap-3">
            <div className="group relative">
              {showAvatarFallback ? (
                <AvatarFallbackStatic />
              ) : (
                <img
                  src={activeAvatarSrc}
                  alt={user.name}
                  onError={() => setImgError(true)}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover ring-4 ring-white dark:ring-slate-900 shadow-lg bg-slate-200 dark:bg-slate-800"
                />
              )}

              {isEditing && !showAvatarFallback && (
                <button
                  type="button"
                  onClick={() => void handleDeleteAvatarFromSupabase()}
                  disabled={isRemovingPhoto}
                  aria-label="Eliminar foto de perfil"
                  title="Eliminar foto de perfil"
                  className="absolute inset-0 rounded-full bg-slate-950/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity duration-200 ring-4 ring-white dark:ring-slate-900 cursor-pointer disabled:opacity-100"
                >
                  <Trash2 className="w-5 h-5 text-rose-400" />
                  <span className="text-[10px] font-semibold">
                    {isRemovingPhoto ? 'Borrando...' : 'Quitar'}
                  </span>
                </button>
              )}

              {isEditing ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Seleccionar foto desde el dispositivo"
                  title="Cambiar foto desde el dispositivo"
                  className="absolute bottom-1 right-1 z-10 p-2 rounded-full bg-accent hover:bg-accent-hover text-accent-ink ring-2 ring-white dark:ring-slate-900 shadow-md active:scale-95 transition-all cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              ) : (
                user.isSellerMode && (
                  <span
                    title="Vendedor verificado"
                    className="absolute bottom-1 right-1 p-1.5 rounded-full bg-accent text-accent-ink ring-2 ring-white dark:ring-slate-900 shadow"
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                )
              )}
            </div>

            {!isEditing ? (
              <button
                type="button"
                onClick={handleStartEdit}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-accent hover:text-accent active:scale-95 transition-all shadow-2xs cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5 text-accent" />
                Editar perfil
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-accent-ink text-xs font-semibold shadow-sm active:scale-95 transition-all disabled:opacity-60 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  {isSaving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            )}
          </div>

          {saveError && (
            <p className="mb-4 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 rounded-xl">
              {saveError}
            </p>
          )}

          {!isEditing ? (
            <div className="space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {user.name}
                  </h2>
                  {user.isSellerMode && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-accent-soft text-accent">
                      Modo Vendedor
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-accent" />
                    {user.neighborhood || 'Sin barrio'}, Montevideo
                  </span>
                  {user.phone && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-accent" />+{user.phone}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {user.bio || 'Todavía no agregaste una biografía.'}
              </p>

              <div className="grid grid-cols-3 gap-2.5 pt-2">
                <div className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-center">
                  <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {userApartments.length}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Publicaciones
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-center">
                  <p className="text-base sm:text-lg font-bold text-accent tabular-nums inline-flex items-center justify-center gap-1">
                    <Star className="w-4 h-4 fill-current" />
                    {reviewsRating.toFixed(1)}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Puntuación
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-center">
                  <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {reviewsCount}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Reseñas
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Usuario / Nombre
                  </span>
                  <input
                    type="text"
                    required
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="Tu usuario"
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-all"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Barrio en Montevideo
                  </span>
                  <select
                    value={draftNeighborhood}
                    onChange={(e) => setDraftNeighborhood(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-all"
                  >
                    {MONTEVIDEO_NEIGHBORHOODS.map((hood) => (
                      <option key={hood} value={hood}>
                        {hood}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Teléfono (Uruguay)
                  </span>
                  <input
                    type="tel"
                    value={draftPhone}
                    onChange={(e) => setDraftPhone(e.target.value)}
                    placeholder="598 99 123 456"
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-all"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Biografía
                </span>
                <textarea
                  rows={3}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  placeholder="Contá un poco sobre vos..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-all resize-none"
                />
              </label>
            </div>
          )}
        </form>
      </section>

      {/* 2. Mis publicaciones (cuando está en Modo Vendedor) */}
      {user.isSellerMode && (
        <section className="animate-rentio-card space-y-4">
          <div className="flex items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2.5">
              <span className="p-2.5 rounded-2xl border border-slate-200/70 dark:border-slate-800/80 bg-accent-soft text-accent">
                <Building2 className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  Mis publicaciones
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Propiedades gestionadas por vos
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenPublishRoute}
              aria-label="Registrar nuevo apartamento"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-accent hover:bg-accent-hover text-accent-ink text-xs font-semibold shadow-sm active:scale-95 transition-all duration-200 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" /> Publicar apto
            </button>
          </div>

          {userApartments.length === 0 ? (
            <div className="rounded-[28px] border border-dashed border-slate-300/80 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50 backdrop-blur-md p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Todavía no publicaste apartamentos. Tocá{' '}
              <strong className="text-accent">+ Publicar apto</strong> para cargar uno.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {userApartments.map((apt, idx) => (
                <AptCard
                  key={apt.id}
                  apartment={apt}
                  index={idx}
                  onOpenDetails={onOpenDetails}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. Sección Reseñas del usuario desde Supabase */}
      <section className="animate-rentio-card rounded-[32px] border border-slate-200/75 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-[0_12px_36px_rgb(15,23,42,0.05)] dark:shadow-[0_16px_38px_rgb(0,0,0,0.32)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl border border-slate-200/70 dark:border-slate-800/80 bg-accent-soft text-accent">
              <MessageSquareQuote className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Reseñas
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Comentarios y puntuaciones que dejó la gente sobre {user.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-50/90 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
            <StarRow rating={reviewsRating} />
            <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
              {reviewsRating.toFixed(1)}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              ({reviewsCount})
            </span>
          </div>
        </div>

        {loadingReviews ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[1, 2].map((skeletonIdx) => (
              <div
                key={skeletonIdx}
                className="p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 space-y-2"
              >
                <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-3 w-full rounded bg-slate-200/80 dark:bg-slate-700/80" />
                <div className="h-3 w-2/3 rounded bg-slate-200/80 dark:bg-slate-700/80" />
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Este perfil todavía no tiene reseñas registradas.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="p-4 rounded-2xl border border-slate-200/70 dark:border-slate-700/70 bg-accent-soft/45 dark:bg-slate-800/65 space-y-2 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {rev.author}
                    </p>
                    {rev.date && (
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        {rev.date}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <StarRow rating={rev.rating} />
                    <span className="text-xs font-bold text-accent tabular-nums">
                      {rev.rating.toFixed(1)}
                    </span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  “{rev.comment}”
                </p>

                {rev.tag && (
                  <span className="inline-block text-[10px] px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-accent font-semibold">
                    {rev.tag}
                  </span>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={user}
        isDark={isDark}
        onToggleTheme={onToggleTheme}
        accent={accent}
        onChangeAccent={onChangeAccent}
        onToggleSellerMode={onToggleSellerMode}
        onLogout={onLogout}
      />

      {!onNavigatePublish && (
        <PublishAptView
          isOpen={publishOpen}
          onClose={() => setPublishOpen(false)}
          user={user}
          onPublish={(apt) => {
            void onCreateApartment(apt);
            setPublishOpen(false);
          }}
        />
      )}
    </div>
  );
};