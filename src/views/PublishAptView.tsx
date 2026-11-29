// src/views/PublishAptView.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Minus,
  Trash2,
  Crown,
  Check,
  MapPin,
  Sparkles,
  ImagePlus,
  ChevronDown,
  AlertCircle,
  X,
} from 'lucide-react';
import type { Apartment, GuaranteeType, UserProfile } from '../types/rentio';
import {
  COMMON_AMENITIES,
  MONTEVIDEO_NEIGHBORHOODS,
  URUGUAY_GUARANTEES,
} from '../data/mockData';

interface PublishAptViewProps {
  user: UserProfile;
  onBack: () => void;
  onPublish: (apt: Apartment) => void | Promise<void>;
}

interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

const NUMBER_INPUT_NO_SPINNER_CLASS =
  '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';

const SCROLLBAR_HIDDEN_CLASS =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden';

const Ios26Select: React.FC<{
  value: string;
  placeholder: string;
  options: SelectOption[];
  onChange: (val: string) => void;
  invalid?: boolean;
  leadingIcon?: React.ReactNode;
  ariaLabel: string;
}> = ({
  value,
  placeholder,
  options,
  onChange,
  invalid = false,
  leadingIcon,
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div ref={containerRef} className={`relative ${open ? 'z-30' : 'z-10'}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-4 py-3 rounded-2xl border text-[15px] flex items-center justify-between gap-2 text-left transition-colors duration-150 cursor-pointer ${
          invalid
            ? 'border-rose-400/80 dark:border-rose-500/70 bg-rose-50/70 dark:bg-rose-950/25'
            : open
              ? 'border-accent ring-2 ring-accent/25 bg-white dark:bg-slate-900'
              : 'border-slate-200/90 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 hover:border-accent/45'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {leadingIcon}
          <span
            className={`truncate ${
              selectedOption
                ? 'text-slate-900 dark:text-white font-medium'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <ChevronDown
          className={`w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400 transition-transform duration-150 ${
            open ? 'rotate-180 text-accent' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`animate-rentio-popover absolute left-0 right-0 mt-2 z-50 max-h-60 overflow-y-auto no-scrollbar-mobile ${SCROLLBAR_HIDDEN_CLASS} p-1.5 rounded-3xl border border-slate-200/90 dark:border-white/15 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 rounded-2xl text-left text-sm flex items-center justify-between gap-2 transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-accent-soft text-accent font-semibold'
                    : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100/90 dark:hover:bg-white/10'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {opt.hint && (
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                    {opt.hint}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

async function fileToCompactPhotoDataUrl(
  file: File,
  maxSize = 640
): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('No se pudo leer la imagen'));
    reader.onerror = () => reject(new Error('Error al leer la imagen'));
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
  return canvas.toDataURL('image/jpeg', 0.78);
}

export const PublishAptView: React.FC<PublishAptViewProps> = ({
  user,
  onBack,
  onPublish,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [address, setAddress] = useState('');
  const [operation, setOperation] = useState<'alquiler' | 'venta' | ''>('');
  const [priceInput, setPriceInput] = useState('');
  const [currency, setCurrency] = useState<'UYU' | 'USD' | ''>('');
  const [commonExpensesInput, setCommonExpensesInput] = useState('');
  const [bedroomsInput, setBedroomsInput] = useState('');
  const [bathroomsInput, setBathroomsInput] = useState('');
  const [areaM2Input, setAreaM2Input] = useState('');
  const [floorInput, setFloorInput] = useState('');
  const [guarantees, setGuarantees] = useState<GuaranteeType[]>([]);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [description, setDescription] = useState('');

  const [photos, setPhotos] = useState<string[]>([]);
  const [isProcessingPhotos, setIsProcessingPhotos] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [showValidationMarks, setShowValidationMarks] = useState(false);

  useEffect(() => {
    return () => {
      setPhotos([]);
    };
  }, []);

  useEffect(() => {
    if (!notification) return;
    const timer = window.setTimeout(() => setNotification(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notification]);

  const triggerNotice = (msg: string) => {
    setShowValidationMarks(true);
    setNotification(msg);
  };

  const toggleGuarantee = (g: GuaranteeType) => {
    setGuarantees((prev) =>
      prev.includes(g) ? prev.filter((item) => item !== g) : [...prev, g]
    );
  };

  const toggleAmenity = (a: string) => {
    setAmenities((prev) =>
      prev.includes(a) ? prev.filter((item) => item !== a) : [...prev, a]
    );
  };

  const handleSelectPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setIsProcessingPhotos(true);
    try {
      const processed = await Promise.all(
        files.map((file) => fileToCompactPhotoDataUrl(file))
      );
      setPhotos((prev) => {
        const next = [...prev, ...processed];
        if (next.length >= 2 && notification?.includes('2 fotos')) {
          setNotification(null);
        }
        return next;
      });
    } finally {
      setIsProcessingPhotos(false);
    }
  };

  const handleRemovePhoto = (indexToRemove: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSetCoverPhoto = (indexToPromote: number) => {
    if (indexToPromote <= 0) return;
    setPhotos((prev) => {
      const chosen = prev[indexToPromote];
      if (!chosen) return prev;
      const rest = prev.filter((_, idx) => idx !== indexToPromote);
      return [chosen, ...rest];
    });
  };

  const stepNumericField = (
    currentRaw: string,
    setter: React.Dispatch<React.SetStateAction<string>>,
    delta: number,
    min = 0
  ) => {
    const parsed = Number(currentRaw);
    const base = currentRaw.trim() === '' || Number.isNaN(parsed) ? min : parsed;
    setter(String(Math.max(min, base + delta)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const missingFields: string[] = [];
    if (!title.trim()) missingFields.push('título');
    if (!neighborhood.trim()) missingFields.push('barrio');
    if (!address.trim()) missingFields.push('dirección');
    if (!operation) missingFields.push('modalidad');
    if (!currency) missingFields.push('moneda');
    if (!priceInput.trim() || Number(priceInput) <= 0) missingFields.push('precio');
    if (!commonExpensesInput.trim()) missingFields.push('gastos comunes');
    if (!bedroomsInput.trim()) missingFields.push('dormitorios');
    if (!bathroomsInput.trim() || Number(bathroomsInput) < 1)
      missingFields.push('baños');
    if (!areaM2Input.trim() || Number(areaM2Input) <= 0)
      missingFields.push('área (m²)');
    if (!floorInput.trim()) missingFields.push('piso');
    if (guarantees.length === 0) missingFields.push('garantías');
    if (amenities.length === 0) missingFields.push('comodidades');
    if (!description.trim()) missingFields.push('descripción');

    if (photos.length < 2) {
      triggerNotice(
        'Subí al menos 2 fotos y completá todos los campos obligatorios.'
      );
      return;
    }

    if (missingFields.length > 0) {
      triggerNotice(
        `Completá los campos obligatorios: ${missingFields.join(', ')}.`
      );
      return;
    }

    const validOperation = operation as 'alquiler' | 'venta';
    const validCurrency = currency as 'UYU' | 'USD';
    const numericPrice = Number(priceInput);

    setIsSubmitting(true);
    try {
      const newApt: Apartment = {
        id: `apt-${Date.now()}`,
        title: title.trim(),
        neighborhood,
        address: address.trim(),
        operation: validOperation,
        price: numericPrice,
        currency: validCurrency,
        commonExpensesUYU: Math.max(0, Number(commonExpensesInput) || 0),
        bedrooms: Math.max(0, Number(bedroomsInput) || 0),
        bathrooms: Math.max(1, Number(bathroomsInput) || 1),
        areaM2: Math.max(1, Number(areaM2Input) || 1),
        floor: Math.max(0, Number(floorInput) || 0),
        isNew: true,
        isDeal:
          validOperation === 'alquiler' &&
          validCurrency === 'UYU' &&
          numericPrice <= 29000,
        guarantees,
        amenities,
        description: description.trim(),
        images: photos,
        mapCoords: {
          x: Math.round(25 + Math.random() * 50),
          y: Math.round(25 + Math.random() * 50),
        },
        seller: {
          id: user.id,
          name: user.name,
          avatar: user.avatar,
          phone: user.phone,
          verified: true,
          rating: user.rating,
          reviewsCount: user.reviewsCount,
          reviews: user.reviews,
        },
        communityNotes: [],
      };

      await onPublish(newApt);
      setPhotos([]);
      onBack();
    } finally {
      setIsSubmitting(false);
    }
  };

  const neighborhoodOptions: SelectOption[] = MONTEVIDEO_NEIGHBORHOODS.map(
    (hood) => ({
      value: hood,
      label: hood,
      hint: 'Montevideo',
    })
  );

  const operationOptions: SelectOption[] = [
    { value: 'alquiler', label: 'Alquiler', hint: 'Mensual' },
    { value: 'venta', label: 'Venta', hint: 'Propiedad' },
  ];

  const currencyOptions: SelectOption[] = [
    { value: 'UYU', label: 'Pesos ($U)', hint: 'UYU' },
    { value: 'USD', label: 'Dólares (USD)', hint: 'USD' },
  ];

  const photosInvalid = showValidationMarks && photos.length < 2;
  const titleInvalid = showValidationMarks && !title.trim();
  const neighborhoodInvalid = showValidationMarks && !neighborhood.trim();
  const addressInvalid = showValidationMarks && !address.trim();
  const operationInvalid = showValidationMarks && !operation;
  const currencyInvalid = showValidationMarks && !currency;
  const priceInvalid =
    showValidationMarks && (!priceInput.trim() || Number(priceInput) <= 0);
  const expensesInvalid = showValidationMarks && !commonExpensesInput.trim();
  const bedroomsInvalid = showValidationMarks && !bedroomsInput.trim();
  const bathroomsInvalid =
    showValidationMarks && (!bathroomsInput.trim() || Number(bathroomsInput) < 1);
  const areaInvalid =
    showValidationMarks && (!areaM2Input.trim() || Number(areaM2Input) <= 0);
  const floorInvalid = showValidationMarks && !floorInput.trim();
  const guaranteesInvalid = showValidationMarks && guarantees.length === 0;
  const amenitiesInvalid = showValidationMarks && amenities.length === 0;
  const descriptionInvalid = showValidationMarks && !description.trim();

  const surfaceClass =
    'rounded-[28px] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 shadow-[0_8px_24px_rgb(15,23,42,0.04)] dark:shadow-[0_12px_28px_rgb(0,0,0,0.28)] transition-colors duration-150';

  const getFieldClass = (isInvalid: boolean) =>
    `w-full px-4 py-3 rounded-2xl border text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none transition-colors duration-150 ${
      isInvalid
        ? 'border-rose-400/80 dark:border-rose-500/70 bg-rose-50/70 dark:bg-rose-950/25 focus:ring-2 focus:ring-rose-400/30'
        : 'border-slate-200/90 dark:border-white/10 bg-slate-50/90 dark:bg-slate-950/60 focus:ring-2 focus:ring-accent/30 focus:border-accent hover:bg-white dark:hover:bg-slate-950/80'
    }`;

  const stepperBtn =
    'w-9 h-9 rounded-2xl flex items-center justify-center border border-slate-200/90 dark:border-white/12 bg-white dark:bg-slate-800/85 text-slate-700 dark:text-slate-200 hover:border-accent hover:text-accent active:scale-95 transition-colors duration-150 cursor-pointer shrink-0';

  const stepperFields = [
    {
      label: 'Dormitorios',
      value: bedroomsInput,
      setter: setBedroomsInput,
      step: 1,
      min: 0,
      placeholder: 'Cant.',
      invalid: bedroomsInvalid,
    },
    {
      label: 'Baños',
      value: bathroomsInput,
      setter: setBathroomsInput,
      step: 1,
      min: 1,
      placeholder: 'Cant.',
      invalid: bathroomsInvalid,
    },
    {
      label: 'Área (m²)',
      value: areaM2Input,
      setter: setAreaM2Input,
      step: 5,
      min: 1,
      placeholder: 'm²',
      invalid: areaInvalid,
    },
    {
      label: 'Piso',
      value: floorInput,
      setter: setFloorInput,
      step: 1,
      min: 0,
      placeholder: 'Piso',
      invalid: floorInvalid,
    },
  ];

  const coverPhoto = photos[0];
  const extraPhotos = photos.slice(1);

  return (
    <div className="animate-rentio-view max-w-3xl mx-auto pb-12 space-y-5">
      {notification && (
        <div
          role="alert"
          className="animate-rentio-popover fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,34rem)] px-4 py-3.5 rounded-[24px] border border-rose-300/70 dark:border-rose-500/35 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl flex items-start gap-3"
        >
          <span className="p-1.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5">
            <AlertCircle className="w-4 h-4" />
          </span>
          <p className="text-xs sm:text-[13px] font-medium leading-snug text-slate-800 dark:text-slate-100 flex-1">
            {notification}
          </p>
          <button
            type="button"
            aria-label="Cerrar notificación"
            onClick={() => setNotification(null)}
            className="p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <header className="sticky top-3 z-20 flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 rounded-[28px] border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/85 backdrop-blur-xl shadow-sm transition-colors duration-150">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver al perfil"
            className="p-2.5 rounded-full border border-slate-200/90 dark:border-white/12 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-accent hover:text-accent active:scale-95 transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div>
            <p className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
              <Sparkles className="w-3 h-3" /> Nueva publicación
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Registrar apartamento
            </h1>
          </div>
        </div>

        <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-white/8 border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300 tabular-nums">
          {photos.length}/2 fotos mín.
        </span>
      </header>

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => void handleSelectPhotos(e)}
          className="hidden"
        />

        {/* Fotos */}
        <div className="space-y-3">
          {!coverPhoto ? (
            <button
              type="button"
              disabled={isProcessingPhotos}
              onClick={() => fileInputRef.current?.click()}
              className={`group relative w-full h-48 sm:h-56 rounded-[30px] border flex flex-col items-center justify-center gap-2 overflow-hidden transition-colors duration-150 cursor-pointer ${
                photosInvalid
                  ? 'border-rose-400/85 dark:border-rose-500/70 bg-rose-50/50 dark:bg-rose-950/20'
                  : 'border-slate-200/90 dark:border-white/12 bg-white/80 dark:bg-slate-900/65 hover:border-accent/60 hover:bg-white dark:hover:bg-slate-900/85'
              }`}
            >
              <span className="w-12 h-12 rounded-2xl bg-accent-soft text-accent flex items-center justify-center">
                <ImagePlus className="w-6 h-6" />
              </span>
              <span className="text-[15px] font-medium text-slate-600 dark:text-slate-300">
                {isProcessingPhotos
                  ? 'Preparando fotos...'
                  : 'Portada y galería (mínimo 2 fotos)'}
              </span>
            </button>
          ) : (
            <div className="space-y-3">
              <div
                className={`group relative h-52 sm:h-64 rounded-[30px] overflow-hidden border transition-colors duration-150 ${
                  photosInvalid
                    ? 'border-rose-400/85 dark:border-rose-500/70'
                    : 'border-slate-200/90 dark:border-white/12'
                }`}
              >
                <img
                  src={coverPhoto}
                  alt="Portada del apartamento"
                  className="w-full h-full object-cover"
                />

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/70 text-white text-xs font-semibold absolute top-3 left-3 pointer-events-none">
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  Portada
                </span>

                <div className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150 flex items-center justify-center gap-2.5 p-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-slate-900 text-xs font-semibold active:scale-95 transition-transform cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-accent" />
                    Agregar más
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(0)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold active:scale-95 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Eliminar
                  </button>
                </div>
              </div>

              <div className={`flex items-center gap-2.5 overflow-x-auto no-scrollbar-mobile ${SCROLLBAR_HIDDEN_CLASS} pb-1`}>
                {extraPhotos.map((photoSrc, idx) => {
                  const realIndex = idx + 1;
                  return (
                    <div
                      key={`${realIndex}-${photoSrc.slice(0, 20)}`}
                      className="group relative w-24 h-20 rounded-2xl overflow-hidden border border-slate-200/90 dark:border-white/10 shrink-0"
                    >
                      <img
                        src={photoSrc}
                        alt={`Foto ${realIndex + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-slate-950/65 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150 flex flex-col items-center justify-center gap-1 p-1">
                        <button
                          type="button"
                          onClick={() => handleSetCoverPhoto(realIndex)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white text-slate-900 text-[10px] font-semibold hover:text-accent transition-colors cursor-pointer"
                        >
                          <Crown className="w-2.5 h-2.5 text-amber-500" />
                          Portada
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(realIndex)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold hover:bg-rose-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                          Quitar
                        </button>
                      </div>
                    </div>
                  );
                })}

                <button
                  type="button"
                  disabled={isProcessingPhotos}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Agregar más fotos"
                  className="w-24 h-20 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white/70 dark:bg-slate-900/60 hover:border-accent text-slate-500 dark:text-slate-400 hover:text-accent flex flex-col items-center justify-center gap-1 active:scale-95 transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-5 h-5" />
                  <span className="text-[11px] font-semibold">Añadir</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Título y ubicación */}
        <div className={`${surfaceClass} p-4 sm:p-5 space-y-4`}>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título del apartamento"
            className={getFieldClass(titleInvalid)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Barrio
              </span>
              <Ios26Select
                ariaLabel="Seleccionar barrio"
                value={neighborhood}
                placeholder="Seleccioná un barrio"
                options={neighborhoodOptions}
                onChange={setNeighborhood}
                invalid={neighborhoodInvalid}
                leadingIcon={
                  <MapPin className="w-4 h-4 text-accent shrink-0" />
                }
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Dirección
              </span>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Calle y número"
                className={getFieldClass(addressInvalid)}
              />
            </div>
          </div>
        </div>

        {/* Precio y gastos */}
        <div className={`${surfaceClass} relative z-0 p-4 sm:p-5 space-y-4`}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Modalidad
              </span>
              <Ios26Select
                ariaLabel="Seleccionar modalidad"
                value={operation}
                placeholder="Elegí modalidad"
                options={operationOptions}
                onChange={(val) => setOperation(val as 'alquiler' | 'venta')}
                invalid={operationInvalid}
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Moneda
              </span>
              <Ios26Select
                ariaLabel="Seleccionar moneda"
                value={currency}
                placeholder="Elegí moneda"
                options={currencyOptions}
                onChange={(val) => setCurrency(val as 'UYU' | 'USD')}
                invalid={currencyInvalid}
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Precio
              </span>
              <input
                type="number"
                min={0}
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                placeholder="Ingresá el precio"
                className={`${getFieldClass(priceInvalid)} ${NUMBER_INPUT_NO_SPINNER_CLASS} font-semibold tabular-nums`}
              />
            </div>
          </div>

          <div className="max-w-xs space-y-1.5">
            <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Gastos comunes ($U)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Bajar gastos comunes"
                onClick={() =>
                  stepNumericField(
                    commonExpensesInput,
                    setCommonExpensesInput,
                    -500,
                    0
                  )
                }
                className={stepperBtn}
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                min={0}
                value={commonExpensesInput}
                onChange={(e) => setCommonExpensesInput(e.target.value)}
                placeholder="Monto en $U"
                className={`${getFieldClass(expensesInvalid)} ${NUMBER_INPUT_NO_SPINNER_CLASS} text-center font-semibold tabular-nums`}
              />
              <button
                type="button"
                aria-label="Subir gastos comunes"
                onClick={() =>
                  stepNumericField(
                    commonExpensesInput,
                    setCommonExpensesInput,
                    500,
                    0
                  )
                }
                className={stepperBtn}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Ambientes y medidas */}
        <div className={`${surfaceClass} relative z-0 p-4 sm:p-5`}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {stepperFields.map((field) => (
              <div key={field.label} className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {field.label}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Reducir ${field.label}`}
                    onClick={() =>
                      stepNumericField(
                        field.value,
                        field.setter,
                        -field.step,
                        field.min
                      )
                    }
                    className={stepperBtn}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    min={field.min}
                    value={field.value}
                    onChange={(e) => field.setter(e.target.value)}
                    placeholder={field.placeholder}
                    className={`${getFieldClass(field.invalid)} ${NUMBER_INPUT_NO_SPINNER_CLASS} px-2 text-center font-semibold tabular-nums`}
                  />
                  <button
                    type="button"
                    aria-label={`Aumentar ${field.label}`}
                    onClick={() =>
                      stepNumericField(
                        field.value,
                        field.setter,
                        field.step,
                        field.min
                      )
                    }
                    className={stepperBtn}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Garantías y comodidades */}
        <div
          className={`${surfaceClass} relative z-0 p-4 sm:p-5 space-y-4 ${
            guaranteesInvalid || amenitiesInvalid
              ? 'border-rose-400/75 dark:border-rose-500/60'
              : ''
          }`}
        >
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Garantías
            </span>
            <div className="flex flex-wrap gap-2">
              {URUGUAY_GUARANTEES.map((g) => {
                const active = guarantees.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGuarantee(g)}
                    className={`px-4 py-2 rounded-full text-[13px] font-semibold border transition-colors duration-150 active:scale-95 cursor-pointer ${
                      active
                        ? 'bg-accent text-accent-ink border-accent'
                        : 'bg-slate-50/90 dark:bg-slate-950/60 text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-white/10 hover:border-accent/60'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Comodidades
            </span>
            <div className="flex flex-wrap gap-2">
              {COMMON_AMENITIES.map((a) => {
                const active = amenities.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAmenity(a)}
                    className={`px-3.5 py-1.5 rounded-full text-[13px] border transition-colors duration-150 active:scale-95 cursor-pointer ${
                      active
                        ? 'bg-accent-soft text-accent border-accent/50 font-semibold'
                        : 'bg-slate-50/90 dark:bg-slate-950/50 text-slate-600 dark:text-slate-300 border-slate-200/90 dark:border-white/10 hover:border-accent/50'
                    }`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Descripción y acciones */}
        <div className="relative z-0 space-y-4">
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción del apartamento, luminosidad, edificio y entorno"
            className={`${getFieldClass(descriptionInvalid)} resize-none`}
          />

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-3 rounded-full border border-slate-200/90 dark:border-white/12 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-colors duration-150 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-accent hover:bg-accent-hover text-accent-ink text-sm font-semibold active:scale-95 transition-colors duration-150 cursor-pointer disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              {isSubmitting ? 'Publicando...' : 'Publicar'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};