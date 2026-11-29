// src/views/HomeView.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  Sun,
  Moon,
  Sparkles,
  Award,
  ArrowDownUp,
  ShieldCheck,
  Star,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import type { Apartment } from '../types/rentio';
import type { AccentTheme } from '../hooks/useAccentTheme';
import { MONTEVIDEO_NEIGHBORHOODS } from '../data/mockData';
import { AptCard } from '../components/AptCard';

interface HomeViewProps {
  apartments: Apartment[];
  isLoading?: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  accent?: AccentTheme;
  onChangeAccent?: (accent: AccentTheme) => void;
  onOpenDetails: (id: string) => void;
  onSelectNeighborhood: (neighborhood: string) => void;
  onGoToSearch: () => void;
}

interface TopSellerSummary {
  id: string;
  name: string;
  avatar: string;
  neighborhood: string;
  rating: number;
  reviewsCount: number;
  verified: boolean;
  listingsCount: number;
  featuredAptId: string;
}

const AptCardSkeleton: React.FC = () => (
  <div
    aria-hidden="true"
    className="rounded-[28px] border border-white/75 dark:border-white/10 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl overflow-hidden animate-pulse shadow-[0_8px_24px_rgb(15,23,42,0.03)]"
  >
    <div className="h-48 w-full bg-slate-200/80 dark:bg-slate-800/80" />
    <div className="p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="h-5 w-28 rounded-full bg-slate-200/80 dark:bg-slate-800/80" />
        <div className="h-3.5 w-20 rounded-full bg-slate-200/70 dark:bg-slate-800/70" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-4/5 rounded-full bg-slate-200/80 dark:bg-slate-800/80" />
        <div className="h-3 w-1/2 rounded-full bg-slate-200/65 dark:bg-slate-800/65" />
      </div>
      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/70 flex items-center justify-between">
        <div className="h-3.5 w-24 rounded-full bg-slate-200/75 dark:bg-slate-800/75" />
        <div className="h-5 w-16 rounded-full bg-slate-200/75 dark:bg-slate-800/75" />
      </div>
    </div>
  </div>
);

export const HomeView: React.FC<HomeViewProps> = ({
  apartments,
  isLoading = false,
  isDark,
  onToggleTheme,
  onOpenDetails,
  onGoToSearch,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [logoTextError, setLogoTextError] = useState(false);
  const [heroLogoError, setHeroLogoError] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const newestApartments = useMemo(() => {
    const flagged = apartments.filter((a) => a.isNew);
    return (flagged.length > 0 ? flagged : apartments).slice(0, 6);
  }, [apartments]);

  const topRatedApartments = useMemo(() => {
    return [...apartments]
      .sort(
        (a, b) =>
          (b.seller?.rating ?? 0) - (a.seller?.rating ?? 0) ||
          (b.seller?.reviewsCount ?? 0) - (a.seller?.reviewsCount ?? 0)
      )
      .slice(0, 6);
  }, [apartments]);

  const lowestPriceApartments = useMemo(() => {
    const normalizeComparablePrice = (apt: Apartment) =>
      apt.currency === 'USD' ? apt.price * 42 : apt.price;

    return [...apartments]
      .sort((a, b) => normalizeComparablePrice(a) - normalizeComparablePrice(b))
      .slice(0, 6);
  }, [apartments]);

  const topSellers = useMemo<TopSellerSummary[]>(() => {
    const map = new Map<string, TopSellerSummary>();

    for (const apt of apartments) {
      const seller = apt.seller;
      if (!seller?.id) continue;

      const existing = map.get(seller.id);
      if (!existing) {
        map.set(seller.id, {
          id: seller.id,
          name: seller.name,
          avatar: seller.avatar ?? '',
          neighborhood: apt.neighborhood,
          rating: Number(seller.rating ?? 5),
          reviewsCount: Number(seller.reviewsCount ?? seller.reviews?.length ?? 0),
          verified: Boolean(seller.verified),
          listingsCount: 1,
          featuredAptId: apt.id,
        });
      } else {
        existing.listingsCount += 1;
        if (Number(seller.rating ?? 0) > existing.rating) {
          existing.rating = Number(seller.rating);
        }
      }
    }

    return Array.from(map.values())
      .sort(
        (a, b) =>
          b.rating - a.rating ||
          b.reviewsCount - a.reviewsCount ||
          b.listingsCount - a.listingsCount
      )
      .slice(0, 6);
  }, [apartments]);

  return (
    <div className="animate-rentio-view space-y-8">
      {/* Header fijado: capa extendida hacia arriba para evitar cualquier corte superior */}
      <header className="sticky top-0 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 pt-3.5 pb-9 flex items-center justify-between gap-4 transition-colors duration-300">
        <div
          aria-hidden="true"
          style={{
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 28%, black 58%, transparent 100%), var(--rentio-side-mask, linear-gradient(to right, black, black))',
            WebkitMaskComposite: 'source-in',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, black 28%, black 58%, transparent 100%), var(--rentio-side-mask, linear-gradient(to right, black, black))',
            maskComposite: 'intersect',
          }}
          className={`pointer-events-none absolute inset-x-0 -top-24 bottom-0 [--rentio-side-mask:linear-gradient(to_right,black,black)] md:[--rentio-side-mask:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)] bg-gradient-to-b from-slate-50 via-slate-50/65 to-transparent dark:from-slate-950 dark:via-slate-950/65 dark:to-transparent backdrop-blur-xl transition-opacity duration-200 ${
            isScrolled ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div className="relative z-10 flex items-center gap-3 min-w-0">
          {!logoTextError ? (
            <img
              src="/logo-text.png"
              alt="Rentio"
              onError={() => setLogoTextError(true)}
              className="h-7 sm:h-8 w-auto object-contain select-none dark:brightness-110"
            />
          ) : (
            <span className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Rentio
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
          className="relative z-10 p-3 rounded-full border border-white/80 dark:border-white/12 bg-white/80 dark:bg-slate-900/75 backdrop-blur-xl text-accent hover:bg-accent-soft active:scale-95 transition-all duration-200 shadow-[0_8px_24px_rgb(15,23,42,0.06)] dark:shadow-[0_10px_28px_rgb(0,0,0,0.35)] cursor-pointer"
        >
          {isDark ? (
            <Sun className="w-5 h-5" />
          ) : (
            <Moon className="w-5 h-5" />
          )}
        </button>
      </header>

      {/* Hero tipo landing page */}
      <section className="animate-rentio-card rounded-[34px] border border-white/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/70 backdrop-blur-2xl overflow-hidden shadow-[0_14px_40px_rgb(15,23,42,0.05)] dark:shadow-[0_18px_44px_rgb(0,0,0,0.36)]">
        <div
          className="relative px-6 py-8 sm:px-8 sm:py-10"
          style={{
            background:
              'radial-gradient(circle at 88% 15%, var(--accent-soft), transparent 58%)',
          }}
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="max-w-xl space-y-4">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-white/80 dark:border-white/10 bg-white/75 dark:bg-slate-800/75 backdrop-blur-md">
                {!heroLogoError ? (
                  <img
                    src="/logo.png"
                    alt="Logo Rentio"
                    onError={() => setHeroLogoError(true)}
                    className="w-5 h-5 object-contain"
                  />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                )}
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
                  Montevideo · Propiedades directas
                </span>
              </div>

              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
                Tu próximo lugar en Montevideo, claro y sin vueltas.
              </h2>

              <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                Compará precios reales, descubrí novedades y conectá con
                anfitriones mejor puntuados en una interfaz limpia.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onGoToSearch}
                  className="group inline-flex items-center gap-2 px-5 py-3 rounded-full bg-accent hover:bg-accent-hover text-accent-ink text-sm font-semibold shadow-sm active:scale-95 transition-all duration-200 cursor-pointer"
                >
                  Explorar catálogo
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 md:grid-cols-1 gap-2.5 md:w-48 shrink-0">
              <div className="p-3.5 rounded-2xl border border-white/75 dark:border-white/10 bg-white/70 dark:bg-slate-800/60 backdrop-blur-md">
                <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {apartments.length}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Disponibles
                </p>
              </div>

              <div className="p-3.5 rounded-2xl border border-white/75 dark:border-white/10 bg-white/70 dark:bg-slate-800/60 backdrop-blur-md">
                <p className="text-lg sm:text-xl font-bold text-accent tabular-nums">
                  {topSellers.length}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Anfitriones top
                </p>
              </div>

              <div className="p-3.5 rounded-2xl border border-white/75 dark:border-white/10 bg-white/70 dark:bg-slate-800/60 backdrop-blur-md">
                <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {MONTEVIDEO_NEIGHBORHOODS.length}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Barrios
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. Novedades */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-2xl border border-white/80 dark:border-white/10 bg-accent-soft text-accent">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Novedades
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lo último que se sumó en Montevideo
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToSearch}
            className="text-xs font-semibold text-accent hover:text-accent-hover transition-colors cursor-pointer"
          >
            Ver todos
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <AptCardSkeleton key={n} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {newestApartments.map((apt, idx) => (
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

      {/* 2. Mejor puntuados */}
      <section className="space-y-4">
        <div className="flex items-center gap-3 px-1">
          <span className="p-2.5 rounded-2xl border border-white/80 dark:border-white/10 bg-accent-soft text-accent">
            <Award className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Mejor puntuados
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unidades destacadas por la valoración de su anfitrión
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <AptCardSkeleton key={n} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {topRatedApartments.map((apt, idx) => (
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

      {/* 3. Ordenados por precio (menor a mayor) */}
      <section className="space-y-4">
        <div className="flex items-center gap-3 px-1">
          <span className="p-2.5 rounded-2xl border border-white/80 dark:border-white/10 bg-accent-soft text-accent">
            <ArrowDownUp className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Menor precio
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ordenados de menor a mayor valor para comparar rápido
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <AptCardSkeleton key={n} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lowestPriceApartments.map((apt, idx) => (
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

      {/* 4. Vendedores con mejor rate */}
      <section className="animate-rentio-card rounded-[32px] border border-white/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/70 backdrop-blur-2xl p-5 sm:p-6 space-y-4 shadow-[0_12px_36px_rgb(15,23,42,0.05)] dark:shadow-[0_16px_38px_rgb(0,0,0,0.34)]">
        <div className="flex items-center gap-3">
          <span className="p-2.5 rounded-2xl border border-white/80 dark:border-white/10 bg-accent-soft text-accent">
            <Star className="w-4 h-4 fill-current" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Vendedores con mejor rate
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Anfitriones con mayor puntuación y respaldo en la comunidad
            </p>
          </div>
        </div>

        {topSellers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Todavía no hay anfitriones con puntuaciones registradas.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {topSellers.map((seller) => (
              <button
                key={seller.id}
                type="button"
                onClick={() => onOpenDetails(seller.featuredAptId)}
                className="group text-left p-4 rounded-2xl border border-white/80 dark:border-white/10 bg-white/70 dark:bg-slate-800/60 hover:border-accent/50 hover:bg-white/90 dark:hover:bg-slate-800/85 active:scale-[0.99] transition-all duration-200 cursor-pointer space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {seller.avatar ? (
                      <img
                        src={seller.avatar}
                        alt={seller.name}
                        className="w-11 h-11 rounded-full object-cover ring-2 ring-white dark:ring-slate-900 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-accent-soft text-accent font-bold text-sm flex items-center justify-center shrink-0">
                        {seller.name.slice(0, 1).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate flex items-center gap-1">
                        <span className="truncate">{seller.name}</span>
                        {seller.verified && (
                          <ShieldCheck className="w-3.5 h-3.5 text-accent shrink-0" />
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-accent shrink-0" />
                        {seller.neighborhood}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-400 text-xs font-bold tabular-nums shrink-0">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {seller.rating.toFixed(1)}
                  </span>
                </div>

                <div className="pt-2.5 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="tabular-nums">
                    {seller.reviewsCount} reseñas · {seller.listingsCount}{' '}
                    {seller.listingsCount === 1 ? 'unidad' : 'unidades'}
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-semibold text-accent group-hover:translate-x-0.5 transition-transform">
                    Ver unidad <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};