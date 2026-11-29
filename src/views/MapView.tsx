// src/views/MapView.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapPin,
  ArrowUpRight,
  X,
  LocateFixed,
  Plus,
  Minus,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import type { Apartment } from '../types/rentio';

interface MapViewProps {
  apartments: Apartment[];
  onOpenDetails: (id: string) => void;
}

interface LatLngPoint {
  lat: number;
  lng: number;
}

const MONTEVIDEO_CENTER: LatLngPoint = { lat: -34.8836, lng: -56.1586 };
const GEO_CACHE_KEY = 'rentio_mvd_geocode_v1';

const NEIGHBORHOOD_FALLBACKS: Record<string, LatLngPoint> = {
  pocitos: { lat: -34.9067, lng: -56.1516 },
  'punta carretas': { lat: -34.9236, lng: -56.1588 },
  buceo: { lat: -34.8975, lng: -56.1275 },
  malvín: { lat: -34.8925, lng: -56.1035 },
  malvin: { lat: -34.8925, lng: -56.1035 },
  cordón: { lat: -34.9012, lng: -56.1746 },
  cordon: { lat: -34.9012, lng: -56.1746 },
  palermo: { lat: -34.9094, lng: -56.1835 },
  'parque rodó': { lat: -34.9145, lng: -56.1672 },
  'parque rodo': { lat: -34.9145, lng: -56.1672 },
  centro: { lat: -34.9061, lng: -56.1913 },
  'ciudad vieja': { lat: -34.9078, lng: -56.2035 },
  'la blanqueada': { lat: -34.8842, lng: -56.1564 },
  prado: { lat: -34.8625, lng: -56.2085 },
  carrasco: { lat: -34.8832, lng: -56.0545 },
};

function readGeoCache(): Record<string, LatLngPoint> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(GEO_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LatLngPoint>) : {};
  } catch {
    return {};
  }
}

function writeGeoCache(cache: Record<string, LatLngPoint>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignorar errores de cuota de storage
  }
}

function getNeighborhoodFallback(neighborhood?: string, seed = 0): LatLngPoint {
  const key = (neighborhood ?? '').trim().toLowerCase();
  const base = NEIGHBORHOOD_FALLBACKS[key] ?? MONTEVIDEO_CENTER;
  const angle = (seed * 137.5) % 360;
  const rad = (angle * Math.PI) / 180;
  const radius = 0.0018 + (seed % 3) * 0.0008;
  return {
    lat: base.lat + Math.sin(rad) * radius,
    lng: base.lng + Math.cos(rad) * radius,
  };
}

function extractDirectCoords(apt: Apartment): LatLngPoint | null {
  const anyApt = apt as Apartment & {
    lat?: number;
    lng?: number;
    latitude?: number;
    longitude?: number;
    coords?: { lat?: number; lng?: number };
  };
  const lat = anyApt.lat ?? anyApt.latitude ?? anyApt.coords?.lat;
  const lng = anyApt.lng ?? anyApt.longitude ?? anyApt.coords?.lng;
  if (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  ) {
    return { lat, lng };
  }
  return null;
}

function detectIsDark(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

export const MapView: React.FC<MapViewProps> = ({
  apartments,
  onOpenDetails,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(
    apartments[0]?.id ?? null
  );
  const [coordsById, setCoordsById] = useState<Record<string, LatLngPoint>>({});
  const [isDark, setIsDark] = useState<boolean>(detectIsDark);
  const [minimalStyle, setMinimalStyle] = useState<boolean>(true);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const updateTheme = () => setIsDark(detectIsDark());
    updateTheme();

    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const cache = readGeoCache();
    const initialMap: Record<string, LatLngPoint> = {};
    const toGeocode: {
      apt: Apartment;
      queryKey: string;
      queryText: string;
      index: number;
    }[] = [];

    apartments.forEach((apt, index) => {
      const direct = extractDirectCoords(apt);
      if (direct) {
        initialMap[apt.id] = direct;
        return;
      }

      const addressPart = (apt.address ?? '').trim();
      const hoodPart = (apt.neighborhood ?? '').trim();
      const queryText = [addressPart, hoodPart, 'Montevideo, Uruguay']
        .filter(Boolean)
        .join(', ');
      const queryKey = queryText.toLowerCase();

      if (cache[queryKey]) {
        initialMap[apt.id] = cache[queryKey];
      } else {
        initialMap[apt.id] = getNeighborhoodFallback(hoodPart, index);
        if (addressPart) {
          toGeocode.push({ apt, queryKey, queryText, index });
        }
      }
    });

    setCoordsById(initialMap);

    if (toGeocode.length === 0) return;

    (async () => {
      const updatedCache = { ...cache };
      let changed = false;

      for (const item of toGeocode) {
        if (!active) break;
        try {
          const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=uy&q=${encodeURIComponent(
            item.queryText
          )}`;
          const res = await fetch(url, {
            headers: { Accept: 'application/json' },
          });
          if (res.ok) {
            const results = (await res.json()) as Array<{ lat: string; lon: string }>;
            if (results[0]) {
              const lat = Number(results[0].lat);
              const lng = Number(results[0].lon);
              if (Number.isFinite(lat) && Number.isFinite(lng)) {
                const point = { lat, lng };
                updatedCache[item.queryKey] = point;
                changed = true;
                if (active) {
                  setCoordsById((prev) => ({ ...prev, [item.apt.id]: point }));
                }
              }
            }
          }
        } catch {
          // Mantiene el fallback del barrio si falla la red
        }
        await new Promise((r) => setTimeout(r, 350));
      }

      if (changed) {
        writeGeoCache(updatedCache);
      }
    })();

    return () => {
      active = false;
    };
  }, [apartments]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [MONTEVIDEO_CENTER.lat, MONTEVIDEO_CENTER.lng],
      zoom: 13,
      minZoom: 11,
      maxZoom: 18,
      zoomControl: false,
      attributionControl: false,
    });

    const markersLayer = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = markersLayer;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [selectedId]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!tileLayerRef.current) {
      const layer = L.tileLayer(
        'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          maxZoom: 19,
        }
      ).addTo(map);
      tileLayerRef.current = layer;
    }

    const tilePane = map.getPane('tilePane');
    if (tilePane) {
      if (isDark && minimalStyle) {
        tilePane.style.filter =
          'invert(1) hue-rotate(180deg) brightness(0.88) contrast(1.08) saturate(0.75)';
      } else if (isDark) {
        tilePane.style.filter = 'brightness(0.78) contrast(1.05)';
      } else if (minimalStyle) {
        tilePane.style.filter = 'saturate(0.55) contrast(0.96) brightness(1.02)';
      } else {
        tilePane.style.filter = 'none';
      }
    }
  }, [isDark, minimalStyle]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    apartments.forEach((apt, idx) => {
      const point = coordsById[apt.id] ?? getNeighborhoodFallback(apt.neighborhood, idx);
      const isSelected = apt.id === selectedId;
      const photoUrl = apt.images?.[0] ?? '';

      const icon = L.divIcon({
        className: 'rentio-photo-pin-wrapper',
        iconSize: isSelected ? [64, 64] : [52, 52],
        iconAnchor: isSelected ? [32, 32] : [26, 26],
        html: `
          <div class="rentio-photo-pin ${isSelected ? 'is-selected' : ''}">
            <div class="rentio-photo-ring">
              ${
                photoUrl
                  ? `<img src="${photoUrl}" alt="${apt.title.replace(/"/g, '&quot;')}" loading="lazy" />`
                  : `<span>${apt.neighborhood.slice(0, 2).toUpperCase()}</span>`
              }
            </div>
          </div>
        `,
      });

      const marker = L.marker([point.lat, point.lng], {
        icon,
        zIndexOffset: isSelected ? 900 : 100,
      });

      marker.on('click', () => {
        setSelectedId(apt.id);
        map.panTo([point.lat, point.lng], { animate: true, duration: 0.35 });
      });

      marker.addTo(layer);
    });
  }, [apartments, coordsById, selectedId]);

  const selectedApt = useMemo(
    () => apartments.find((a) => a.id === selectedId) ?? null,
    [apartments, selectedId]
  );

  const handleCenterMontevideo = () => {
    mapInstanceRef.current?.setView(
      [MONTEVIDEO_CENTER.lat, MONTEVIDEO_CENTER.lng],
      13,
      { animate: true }
    );
  };

  const handleZoom = (delta: number) => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.setZoom(map.getZoom() + delta, { animate: true });
  };

  const selectedPriceLabel = selectedApt
    ? selectedApt.currency === 'UYU'
      ? `$U ${selectedApt.price.toLocaleString('es-UY')}`
      : `US$ ${selectedApt.price.toLocaleString('en-US')}`
    : '';

  return (
    <div className="animate-rentio-view pt-1 lg:pt-4 pb-1 lg:pb-1">
      <style>{`
        .rentio-photo-pin-wrapper {
          background: transparent !important;
          border: none !important;
        }
        .rentio-photo-pin {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
          cursor: pointer;
        }
        .rentio-photo-pin:hover {
          transform: scale(1.08);
        }
        .rentio-photo-pin.is-selected {
          transform: scale(1.16);
        }
        .rentio-photo-ring {
          width: 48px;
          height: 48px;
          border-radius: 9999px;
          overflow: hidden;
          border: 3px solid rgba(255, 255, 255, 0.92);
          box-shadow: 0 10px 24px rgba(15, 23, 42, 0.28);
          background: var(--accent-soft);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 12px;
          color: var(--accent);
          transition: border-color 200ms ease, box-shadow 200ms ease;
        }
        .dark .rentio-photo-ring {
          border-color: rgba(255, 255, 255, 0.28);
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.55);
        }
        .rentio-photo-pin.is-selected .rentio-photo-ring {
          width: 58px;
          height: 58px;
          border-color: var(--accent);
          box-shadow: 0 14px 30px rgba(0, 0, 0, 0.35), 0 0 0 4px var(--accent-soft);
        }
        .rentio-photo-ring img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
      `}</style>

      {/* Div general: más margen arriba y menos espacio abajo en desktop */}
      <div className="flex flex-col lg:flex-row gap-6 items-stretch">
        <div
          className={`relative h-[70vh] min-h-[550px] lg:h-[80vh] lg:min-h-[480px] w-full ${
            selectedApt ? 'lg:w-3/4' : 'lg:w-full'
          } rounded-[32px] overflow-hidden border border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-slate-900 shadow-[0_14px_40px_rgb(15,23,42,0.08)] dark:shadow-[0_18px_46px_rgb(0,0,0,0.45)] transition-all duration-300`}
        >
          <div
            ref={mapContainerRef}
            className="absolute inset-0 z-0 h-full w-full"
          />

          {/* Controles flotantes del mapa */}
          <div className="absolute top-3.5 right-3.5 z-[400] flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleZoom(1)}
              aria-label="Acercar mapa"
              className="w-10 h-10 rounded-full backdrop-blur-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/12 text-slate-800 dark:text-slate-100 hover:text-accent flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleZoom(-1)}
              aria-label="Alejar mapa"
              className="w-10 h-10 rounded-full backdrop-blur-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/12 text-slate-800 dark:text-slate-100 hover:text-accent flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleCenterMontevideo}
              aria-label="Centrar en Montevideo"
              className="w-10 h-10 rounded-full backdrop-blur-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/12 text-slate-800 dark:text-slate-100 hover:text-accent flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
            >
              <LocateFixed className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setMinimalStyle((prev) => !prev)}
              aria-label="Cambiar estilo de mapa"
              title={minimalStyle ? 'Mapa limpio' : 'Mapa detallado'}
              className={`w-10 h-10 rounded-full backdrop-blur-xl border flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer ${
                minimalStyle
                  ? 'bg-accent text-accent-ink border-accent'
                  : 'bg-white/80 dark:bg-slate-900/80 border-slate-200/80 dark:border-white/12 text-slate-800 dark:text-slate-100 hover:text-accent'
              }`}
            >
              <Layers className="w-4 h-4" />
            </button>
          </div>

          {/* Card flotante en mobile */}
          {selectedApt && (
            <div className="lg:hidden animate-rentio-popover absolute bottom-3.5 left-3.5 right-3.5 z-[400] rounded-[28px] border border-white/80 dark:border-white/12 bg-white/88 dark:bg-slate-900/88 backdrop-blur-2xl p-3.5 shadow-2xl flex items-center gap-3.5">
              <img
                src={selectedApt.images?.[0]}
                alt={selectedApt.title}
                className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-slate-200/70 dark:border-white/10"
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-accent flex items-center gap-1 truncate">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    {selectedApt.neighborhood}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label="Cerrar tarjeta"
                    className="p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <h2 className="font-bold text-sm text-slate-900 dark:text-white truncate mt-0.5">
                  {selectedApt.title}
                </h2>

                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {selectedApt.bedrooms} dorm. · {selectedApt.areaM2} m² ·{' '}
                  <strong className="text-accent">{selectedPriceLabel}</strong>
                </p>

                <button
                  type="button"
                  onClick={() => onOpenDetails(selectedApt.id)}
                  className="mt-2.5 inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-accent hover:bg-accent-hover text-accent-ink text-xs font-semibold active:scale-95 transition-all cursor-pointer"
                >
                  Ver detalle <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Columna 1/4 en desktop: texto más grande y espaciado cómodo */}
        {selectedApt && (
          <aside className="hidden lg:flex lg:w-1/4 lg:h-[80vh] lg:min-h-[480px] flex-col rounded-[32px] border border-slate-200/80 dark:border-white/10 bg-white/88 dark:bg-slate-900/82 backdrop-blur-2xl overflow-hidden shadow-[0_14px_40px_rgb(15,23,42,0.08)] dark:shadow-[0_18px_46px_rgb(0,0,0,0.45)] animate-rentio-popover">
            <div className="relative h-44 w-full shrink-0 bg-slate-200 dark:bg-slate-800">
              {selectedApt.images?.[0] && (
                <img
                  src={selectedApt.images[0]}
                  alt={selectedApt.title}
                  className="w-full h-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Cerrar tarjeta"
                className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full backdrop-blur-xl bg-slate-950/60 hover:bg-slate-950/80 text-white border border-white/15 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="absolute bottom-3 left-3.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider backdrop-blur-md bg-slate-950/65 text-white">
                {selectedApt.operation}
              </span>
            </div>

            <div className="p-5 flex-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-bold text-accent tabular-nums">
                    {selectedPriceLabel}
                  </span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    GC $U {selectedApt.commonExpensesUYU.toLocaleString('es-UY')}
                  </span>
                </div>

                <h2 className="font-bold text-lg text-slate-900 dark:text-white leading-snug">
                  {selectedApt.title}
                </h2>

                <p className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-accent shrink-0" />
                  <span className="truncate">
                    {selectedApt.address ? `${selectedApt.address}, ` : ''}
                    {selectedApt.neighborhood}
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
                <div className="rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 py-2.5 px-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {selectedApt.bedrooms}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Dorm.
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 py-2.5 px-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {selectedApt.areaM2} m²
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Área
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 py-2.5 px-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Piso {selectedApt.floor}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Nivel
                  </p>
                </div>
              </div>

              {selectedApt.guarantees?.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-accent" /> Garantías
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedApt.guarantees.map((g) => (
                      <span
                        key={g}
                        className="px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedApt.amenities?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {selectedApt.amenities.slice(0, 4).map((am) => (
                    <span
                      key={am}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      {am}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 pt-3 border-t border-slate-200/70 dark:border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => onOpenDetails(selectedApt.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-accent hover:bg-accent-hover text-accent-ink text-sm font-semibold active:scale-95 transition-all cursor-pointer"
              >
                Ver detalle completo <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};