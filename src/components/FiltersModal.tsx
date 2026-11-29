// src/components/FiltersModal.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { X, ChevronDown, RotateCcw } from 'lucide-react';
import type { CurrencyType, GuaranteeType, SearchFilters } from '../types/rentio';
import { MONTEVIDEO_NEIGHBORHOODS, URUGUAY_GUARANTEES } from '../data/mockData';

interface FiltersModalProps {
  isOpen: boolean;
  onClose: () => void;
  filters: SearchFilters;
  onApply: (next: SearchFilters) => void;
}

const NAVBAR_VISIBILITY_EVENT = 'rentio-navbar-visibility';

const setNavbarHidden = (hidden: boolean) => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(NAVBAR_VISIBILITY_EVENT, { detail: { hidden } })
  );
};

const formatDots = (value: number | null | undefined): string => {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  const clean = Math.max(0, Math.round(value));
  return clean.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

const parseDots = (raw: string): number | null => {
  const digitsOnly = raw.replace(/\D/g, '');
  if (!digitsOnly) return null;
  const parsed = Number(digitsOnly);
  return Number.isNaN(parsed) ? null : parsed;
};

export const FiltersModal: React.FC<FiltersModalProps> = ({
  isOpen,
  onClose,
  filters,
  onApply,
}) => {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const [draft, setDraft] = useState<SearchFilters>(filters);
  const [neighborhoodOpen, setNeighborhoodOpen] = useState(false);

  const rangeConfig = useMemo(() => {
    if (draft.currency === 'USD') {
      return { min: 0, max: 500000, step: 2500, defaultMax: 250000 };
    }
    return { min: 0, max: 150000, step: 1000, defaultMax: 80000 };
  }, [draft.currency]);

  const [minText, setMinText] = useState<string>(() =>
    formatDots((filters as SearchFilters & { minPrice?: number | null }).minPrice ?? 0)
  );
  const [maxText, setMaxText] = useState<string>(() =>
    formatDots(filters.maxPrice ?? rangeConfig.defaultMax)
  );

  // Bloqueo estricto de scroll de página mientras el modal está abierto
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    const html = document.documentElement;
    const body = document.body;

    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyTouchAction = body.style.touchAction;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.touchAction = 'none';
    body.style.overscrollBehavior = 'none';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.touchAction = prevBodyTouchAction;
      body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setDraft(filters);
      const currentMin =
        (filters as SearchFilters & { minPrice?: number | null }).minPrice ?? 0;
      const currentMax =
        filters.maxPrice ?? (filters.currency === 'USD' ? 250000 : 80000);
      setMinText(formatDots(currentMin));
      setMaxText(formatDots(currentMax));
      setNeighborhoodOpen(false);
      setNavbarHidden(true);

      const frame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsVisible(true));
      });
      return () => cancelAnimationFrame(frame);
    }

    setIsVisible(false);
    setNavbarHidden(false);
    const timer = setTimeout(() => {
      setShouldRender(false);
    }, 220);
    return () => clearTimeout(timer);
  }, [isOpen, filters]);

  useEffect(() => {
    return () => setNavbarHidden(false);
  }, []);

  if (!shouldRender) return null;

  const currentMinPrice = Math.max(
    rangeConfig.min,
    Math.min(parseDots(minText) ?? 0, rangeConfig.max)
  );
  const currentMaxPrice = Math.max(
    currentMinPrice,
    Math.min(parseDots(maxText) ?? rangeConfig.defaultMax, rangeConfig.max)
  );

  const minPercent =
    ((currentMinPrice - rangeConfig.min) / (rangeConfig.max - rangeConfig.min)) * 100;
  const maxPercent =
    ((currentMaxPrice - rangeConfig.min) / (rangeConfig.max - rangeConfig.min)) * 100;

  const handleMinSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextMin = Math.min(Number(e.target.value), currentMaxPrice);
    setMinText(formatDots(nextMin));
    setDraft((prev) => ({
      ...prev,
      minPrice: nextMin > 0 ? nextMin : null,
    }));
  };

  const handleMaxSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextMax = Math.max(Number(e.target.value), currentMinPrice);
    setMaxText(formatDots(nextMax));
    setDraft((prev) => ({
      ...prev,
      maxPrice: nextMax,
    }));
  };

  const handleMinInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatDots(parseDots(e.target.value));
    setMinText(formatted);
    const num = parseDots(formatted);
    setDraft((prev) => ({
      ...prev,
      minPrice: num !== null && num > 0 ? num : null,
    }));
  };

  const handleMaxInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatDots(parseDots(e.target.value));
    setMaxText(formatted);
    const num = parseDots(formatted);
    setDraft((prev) => ({
      ...prev,
      maxPrice: num,
    }));
  };

  const handleCurrencyChange = (nextCurrency: CurrencyType) => {
    const nextDefaultMax = nextCurrency === 'USD' ? 250000 : 80000;
    setDraft((prev) => ({
      ...prev,
      currency: nextCurrency,
      maxPrice: nextDefaultMax,
    }));
    setMaxText(formatDots(nextDefaultMax));
  };

  const toggleGuarantee = (g: GuaranteeType) => {
    setDraft((prev) => ({
      ...prev,
      guarantees: prev.guarantees.includes(g)
        ? prev.guarantees.filter((item) => item !== g)
        : [...prev.guarantees, g],
    }));
  };

  const handleReset = () => {
    const resetDraft: SearchFilters = {
      ...draft,
      operation: 'all',
      neighborhood: 'Todos',
      minBedrooms: 0,
      maxPrice: null,
      minPrice: null,
      guarantees: [],
    };
    setDraft(resetDraft);
    setMinText(formatDots(0));
    setMaxText(formatDots(rangeConfig.defaultMax));
  };

  const handleConfirm = () => {
    setIsVisible(false);
    setNavbarHidden(false);
    onApply(draft);
  };

  const handleDismiss = () => {
    setIsVisible(false);
    setNavbarHidden(false);
    onClose();
  };

  const currencySymbol = draft.currency === 'USD' ? 'US$' : '$U';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Filtros de búsqueda"
      onClick={handleDismiss}
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => {
        if (e.target === e.currentTarget) {
          e.preventDefault();
        }
      }}
      className={`fixed inset-0 z-50 h-[100dvh] w-screen flex items-center justify-center p-3 sm:p-4 overflow-hidden overscroll-none transition-opacity duration-200 ease-out ${
        isVisible ? 'bg-slate-950/55 opacity-100' : 'bg-slate-950/0 opacity-0'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain touch-pan-y rounded-[28px] border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 shadow-2xl transition-all duration-200 ease-out ${
          isVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 scale-[0.98]'
        }`}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Filtros
          </h2>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Limpiar
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Cerrar filtros"
              className="p-2 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Operación + Moneda */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2">
            <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Operación
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80">
              {(['all', 'alquiler', 'venta'] as const).map((op) => {
                const active = draft.operation === op;
                return (
                  <button
                    key={op}
                    type="button"
                    onClick={() => setDraft({ ...draft, operation: op })}
                    className={`py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      active
                        ? 'bg-accent text-accent-ink'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-700/70'
                    }`}
                  >
                    {op === 'all' ? 'Todos' : op}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Moneda
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80">
              {(['UYU', 'USD'] as const).map((curr) => {
                const active = draft.currency === curr;
                return (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => handleCurrencyChange(curr)}
                    className={`py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-accent text-accent-ink'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-700/70'
                    }`}
                  >
                    {curr === 'UYU' ? '$U' : 'US$'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Desplegable de Barrio acorde a claro/oscuro */}
        <div className="relative">
          <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Barrio
          </span>
          <button
            type="button"
            onClick={() => setNeighborhoodOpen((prev) => !prev)}
            className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[13px] sm:text-sm font-medium text-slate-900 dark:text-white flex items-center justify-between hover:border-accent/60 transition-colors cursor-pointer"
          >
            <span>
              {draft.neighborhood === 'Todos'
                ? 'Todos los barrios'
                : draft.neighborhood}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 dark:text-slate-400 transition-transform duration-150 ${
                neighborhoodOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {neighborhoodOpen && (
            <div className="absolute left-0 right-0 mt-1.5 z-20 max-h-44 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-xl [scrollbar-width:thin] [scrollbar-color:rgba(100,116,139,0.35)_transparent] dark:[scrollbar-color:rgba(148,163,184,0.28)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-button]:w-0 [&::-webkit-scrollbar-button]:h-0 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300/80 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700/80 hover:[&::-webkit-scrollbar-thumb]:bg-slate-400/80 dark:hover:[&::-webkit-scrollbar-thumb]:bg-slate-600/80">
              {['Todos', ...MONTEVIDEO_NEIGHBORHOODS].map((hood) => {
                const selected = draft.neighborhood === hood;
                return (
                  <button
                    key={hood}
                    type="button"
                    onClick={() => {
                      setDraft({ ...draft, neighborhood: hood });
                      setNeighborhoodOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 rounded-xl text-[13px] sm:text-sm font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'bg-accent-soft text-accent font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {hood === 'Todos' ? 'Todos los barrios' : hood}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Rango de precio + inputs editables con puntos */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/50 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Precio
            </span>
            <span className="text-xs font-bold text-accent tabular-nums">
              {currencySymbol} {formatDots(currentMinPrice) || '0'} — {currencySymbol}{' '}
              {formatDots(currentMaxPrice)}
            </span>
          </div>

          <div className="relative h-6 flex items-center select-none">
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-accent rounded-full"
                style={{
                  marginLeft: `${minPercent}%`,
                  width: `${Math.max(0, maxPercent - minPercent)}%`,
                }}
              />
            </div>

            <input
              type="range"
              aria-label="Precio mínimo"
              min={rangeConfig.min}
              max={rangeConfig.max}
              step={rangeConfig.step}
              value={currentMinPrice}
              onChange={handleMinSliderChange}
              className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-accent [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer"
            />
            <input
              type="range"
              aria-label="Precio máximo"
              min={rangeConfig.min}
              max={rangeConfig.max}
              step={rangeConfig.step}
              value={currentMaxPrice}
              onChange={handleMaxSliderChange}
              className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-accent [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Mínimo ({currencySymbol})
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={minText}
                onChange={handleMinInputChange}
                placeholder="0"
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Máximo ({currencySymbol})
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={maxText}
                onChange={handleMaxInputChange}
                placeholder="Sin límite"
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
            </div>
          </div>
        </div>

        {/* Dormitorios */}
        <div>
          <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Dormitorios
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 3].map((num) => {
              const active = draft.minBedrooms === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setDraft({ ...draft, minBedrooms: num })}
                  className={`py-1.5 rounded-2xl text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-accent text-accent-ink border-accent'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:border-accent/50'
                  }`}
                >
                  {num === 0 ? 'Todos' : `${num}+`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Garantías */}
        <div>
          <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Garantía
          </span>
          <div className="flex flex-wrap gap-1.5">
            {URUGUAY_GUARANTEES.map((g) => {
              const active = draft.guarantees.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGuarantee(g)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-accent text-accent-ink border-accent'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:border-accent/50'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          className="w-full py-3 rounded-2xl bg-accent hover:bg-accent-hover text-accent-ink font-semibold text-sm shadow-md active:scale-[0.99] transition-all cursor-pointer"
        >
          Aplicar filtros
        </button>
      </div>
    </div>
  );
};