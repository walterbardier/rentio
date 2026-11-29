// src/components/AptCard.tsx
import React from 'react';
import {
  BedDouble,
  Maximize2,
  MapPin,
  Sparkles,
} from 'lucide-react';
import type { Apartment } from '../types/rentio';

interface AptCardProps {
  apartment: Apartment;
  onOpenDetails: (id: string) => void;
  index?: number;
}

export const AptCard: React.FC<AptCardProps> = ({
  apartment,
  onOpenDetails,
  index = 0,
}) => {
  const coverImage =
    apartment.images?.[0] ||
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&auto=format&fit=crop';

  const formattedPrice =
    apartment.currency === 'UYU'
      ? `$U ${apartment.price.toLocaleString('es-UY')}`
      : `US$ ${apartment.price.toLocaleString('en-US')}`;

  return (
    <article
      onClick={() => onOpenDetails(apartment.id)}
      style={{ animationDelay: `${Math.min(index * 45, 240)}ms` }}
      className="group animate-rentio-card cursor-pointer rounded-[28px] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl shadow-[0_8px_28px_rgb(15,23,42,0.04)] dark:shadow-[0_12px_32px_rgb(0,0,0,0.32)] hover:border-accent/50 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 ease-out overflow-hidden flex flex-col"
    >
      {/* Imagen limpia con operación, badge Nuevo y barrio */}
      <div className="relative h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img
          src={coverImage}
          alt={apartment.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/60 via-slate-950/15 to-transparent" />

        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide backdrop-blur-md bg-white/85 dark:bg-slate-950/75 text-slate-900 dark:text-white border border-white/60 dark:border-white/10">
            {apartment.operation}
          </span>

          {apartment.isNew && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-accent text-accent-ink shadow-xs">
              <Sparkles className="w-3.5 h-3.5" /> Nuevo
            </span>
          )}
        </div>

        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center text-white">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold drop-shadow-sm truncate">
            <MapPin className="w-3.5 h-3.5 text-accent shrink-0" />
            <span className="truncate">{apartment.neighborhood}</span>
          </span>
        </div>
      </div>

      {/* Cuerpo esencial */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
        <div className="space-y-1.5">
          <p className="text-xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
            {formattedPrice}
            {apartment.operation === 'alquiler' && (
              <span className="text-xs sm:text-[13px] font-medium text-slate-500 dark:text-slate-400">
                {' '}
                / mes
              </span>
            )}
          </p>

          <h3 className="text-[15px] font-semibold leading-snug text-slate-800 dark:text-slate-100 line-clamp-1 group-hover:text-accent transition-colors">
            {apartment.title}
          </h3>
        </div>

        <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2 text-xs sm:text-[13px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex items-center gap-1.5">
              <BedDouble className="w-4 h-4 text-accent" />
              {apartment.bedrooms} {apartment.bedrooms === 1 ? 'dorm.' : 'dorms.'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Maximize2 className="w-4 h-4 text-accent" />
              {apartment.areaM2} m²
            </span>
          </div>

          {apartment.guarantees?.[0] && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent-soft text-accent truncate max-w-[110px]">
              {apartment.guarantees[0]}
            </span>
          )}
        </div>
      </div>
    </article>
  );
};