// src/views/SearchView.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X, Sparkles } from 'lucide-react';
import type { Apartment, SearchFilters } from '../types/rentio';
import { AptCard } from '../components/AptCard';
import { FiltersModal } from '../components/FiltersModal';

interface SearchViewProps {
  apartments: Apartment[];
  isLoading?: boolean;
  filters: SearchFilters;
  onChangeFilters: (next: SearchFilters) => void;
  onOpenDetails: (id: string) => void;
}

const SearchCardSkeleton: React.FC = () => (
  <div
    aria-hidden="true"
    className="rounded-[28px] border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/70 backdrop-blur-xl overflow-hidden animate-pulse shadow-[0_8px_24px_rgb(15,23,42,0.04)] dark:shadow-[0_12px_32px_rgb(0,0,0,0.35)]"
  >
    <div className="h-48 w-full bg-slate-200/90 dark:bg-slate-800/85" />
    <div className="p-4 sm:p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="h-5 w-24 rounded-full bg-slate-200/90 dark:bg-slate-800/85" />
        <div className="h-4 w-16 rounded-full bg-slate-200/75 dark:bg-slate-800/70" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-4/5 rounded-full bg-slate-200/90 dark:bg-slate-800/85" />
        <div className="h-3.5 w-1/2 rounded-full bg-slate-200/75 dark:bg-slate-800/70" />
      </div>
      <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between">
        <div className="h-4 w-28 rounded-full bg-slate-200/80 dark:bg-slate-800/75" />
        <div className="h-6 w-16 rounded-full bg-slate-200/80 dark:bg-slate-800/75" />
      </div>
    </div>
  </div>
);

export const SearchView: React.FC<SearchViewProps> = ({
  apartments,
  isLoading = false,
  filters,
  onChangeFilters,
  onOpenDetails,
}) => {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const minPriceFilter =
    (filters as SearchFilters & { minPrice?: number | null }).minPrice ?? null;

  const filteredApartments = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return apartments.filter((apt) => {
      if (filters.operation !== 'all' && apt.operation !== filters.operation) {
        return false;
      }
      if (
        filters.neighborhood !== 'Todos' &&
        apt.neighborhood !== filters.neighborhood
      ) {
        return false;
      }
      if (apt.bedrooms < filters.minBedrooms) {
        return false;
      }
      if (
        minPriceFilter !== null &&
        apt.currency === filters.currency &&
        apt.price < minPriceFilter
      ) {
        return false;
      }
      if (
        filters.maxPrice !== null &&
        apt.currency === filters.currency &&
        apt.price > filters.maxPrice
      ) {
        return false;
      }
      if (
        filters.guarantees.length > 0 &&
        !filters.guarantees.some((g) => apt.guarantees.includes(g))
      ) {
        return false;
      }
      if (q) {
        const haystack =
          `${apt.title} ${apt.neighborhood} ${apt.address} ${apt.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [apartments, filters, minPriceFilter]);

  const activeFiltersCount =
    (filters.operation !== 'all' ? 1 : 0) +
    (filters.neighborhood !== 'Todos' ? 1 : 0) +
    (filters.minBedrooms > 0 ? 1 : 0) +
    (minPriceFilter !== null || filters.maxPrice !== null ? 1 : 0) +
    filters.guarantees.length;

  const resetAllFilters = () => {
    onChangeFilters({
      query: '',
      operation: 'all',
      neighborhood: 'Todos',
      minBedrooms: 0,
      maxPrice: null,
      minPrice: null,
      currency: 'UYU',
      guarantees: [],
      amenities: [],
    } as SearchFilters);
  };

  return (
    <div className="animate-rentio-view space-y-6 pb-24">
      {/* Cabecera estilo iOS */}
      <header className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Buscador
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Encontrá tu lugar en Montevideo por zona, dormitorios, precio o garantía.
        </p>
      </header>

      {/* Barra de búsqueda + botón de filtros flotante con degradado inferior */}
      <div className="sticky top-0 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 pt-3 pb-8">
        <div
          aria-hidden="true"
          style={{
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 22%, black 65%, transparent 100%), var(--rentio-side-mask, linear-gradient(to right, black, black))',
            WebkitMaskComposite: 'source-in',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, black 22%, black 65%, transparent 100%), var(--rentio-side-mask, linear-gradient(to right, black, black))',
            maskComposite: 'intersect',
          }}
          className={`pointer-events-none absolute inset-x-0 -top-12 bottom-0 [--rentio-side-mask:linear-gradient(to_right,black,black)] md:[--rentio-side-mask:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)] bg-gradient-to-b from-slate-50 via-slate-50/75 to-transparent dark:from-slate-950 dark:via-slate-950/75 dark:to-transparent backdrop-blur-xl transition-opacity duration-200 ${
            isScrolled ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-slate-400 dark:text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.query}
              onChange={(e) =>
                onChangeFilters({ ...filters, query: e.target.value })
              }
              placeholder="Buscar barrio, calle, balcón, cochera..."
              className="w-full pl-11 pr-10 py-3 rounded-2xl border border-slate-200/85 dark:border-white/12 bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl text-sm sm:text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-[0_6px_20px_rgb(15,23,42,0.03)] dark:shadow-[0_8px_24px_rgb(0,0,0,0.28)] focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/60 transition-all"
            />
            {filters.query && (
              <button
                type="button"
                onClick={() => onChangeFilters({ ...filters, query: '' })}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-90 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            className="relative inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-2xl bg-accent hover:bg-accent-hover text-accent-ink text-sm font-semibold shadow-md active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filtros</span>
            {activeFiltersCount > 0 && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-white text-slate-900 text-xs font-bold flex items-center justify-center tabular-nums">
                {activeFiltersCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Chips rápidos de filtros activos */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {filters.operation !== 'all' && (
            <button
              type="button"
              onClick={() => onChangeFilters({ ...filters, operation: 'all' })}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent hover:opacity-85 transition-opacity cursor-pointer capitalize"
            >
              <span>{filters.operation}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {filters.neighborhood !== 'Todos' && (
            <button
              type="button"
              onClick={() =>
                onChangeFilters({ ...filters, neighborhood: 'Todos' })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent hover:opacity-85 transition-opacity cursor-pointer"
            >
              <span>{filters.neighborhood}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {filters.minBedrooms > 0 && (
            <button
              type="button"
              onClick={() => onChangeFilters({ ...filters, minBedrooms: 0 })}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent hover:opacity-85 transition-opacity cursor-pointer"
            >
              <span>{filters.minBedrooms}+ dorm.</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {(minPriceFilter !== null || filters.maxPrice !== null) && (
            <button
              type="button"
              onClick={() =>
                onChangeFilters({
                  ...filters,
                  maxPrice: null,
                  minPrice: null,
                } as SearchFilters)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent hover:opacity-85 transition-opacity cursor-pointer tabular-nums"
            >
              <span>
                {filters.currency === 'USD' ? 'US$' : '$U'}{' '}
                {minPriceFilter ? `${minPriceFilter.toLocaleString('es-UY')} - ` : 'hasta '}
                {filters.maxPrice ? filters.maxPrice.toLocaleString('es-UY') : 'sin tope'}
              </span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {filters.guarantees.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() =>
                onChangeFilters({
                  ...filters,
                  guarantees: filters.guarantees.filter((item) => item !== g),
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent hover:opacity-85 transition-opacity cursor-pointer"
            >
              <span>{g}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
      )}

      {/* Contador de resultados */}
      <div className="flex items-center justify-between px-0.5">
        <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 tabular-nums">
          {isLoading
            ? 'Buscando propiedades...'
            : `${filteredApartments.length} ${
                filteredApartments.length === 1
                  ? 'propiedad disponible'
                  : 'propiedades disponibles'
              }`}
        </p>
      </div>

      {/* Estado de carga con skeletons parpadeantes o resultados */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <SearchCardSkeleton key={n} />
          ))}
        </div>
      ) : filteredApartments.length === 0 ? (
        <div className="rounded-[28px] border border-dashed border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-8 sm:p-10 text-center space-y-4">
          <div className="w-11 h-11 mx-auto rounded-2xl bg-accent-soft text-accent flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-bold text-slate-900 dark:text-white">
              No encontramos propiedades con esos filtros
            </p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Probá ampliando el rango de precio, cambiando el barrio o limpiando filtros.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-5 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-accent-ink text-xs sm:text-sm font-semibold shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            Restablecer filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredApartments.map((apt, idx) => (
            <AptCard
              key={apt.id}
              apartment={apt}
              index={idx}
              onOpenDetails={onOpenDetails}
            />
          ))}
        </div>
      )}

      <FiltersModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filters={filters}
        onApply={(next) => {
          onChangeFilters(next);
          setIsFilterOpen(false);
        }}
      />
    </div>
  );
};