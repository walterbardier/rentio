// src/views/AptDetailsView.tsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  MapPin,
  ShieldCheck,
  MessageSquare,
  Phone,
  Send,
  Pencil,
  Check,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Image as ImageIcon,
  Compass,
  Sparkles,
  Tag,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  RotateCw,
  Trash2,
} from 'lucide-react';
import type { Apartment, CurrencyType, GuaranteeType } from '../types/rentio';
import { MONTEVIDEO_NEIGHBORHOODS, URUGUAY_GUARANTEES } from '../data/mockData';
import { supabase } from '../lib/supabase';

interface AptDetailsViewProps {
  apartment: Apartment;
  currentUserId?: string | null;
  onBack: () => void;
  onStartChat: (apartment: Apartment) => void;
  onAddCommunityNote: (apartmentId: string, note: string) => void | Promise<void>;
  onUpdateApartment?: (
    apartmentId: string,
    updates: Partial<Apartment>
  ) => void | Promise<void>;
  onDeleteApartment?: (apartmentId: string) => void | Promise<void>;
  onRefreshApartment?: (apartmentId: string) => void | Promise<void>;
}

interface FeedbackBanner {
  id: number;
  type: 'success' | 'error';
  message: string;
}

interface EditFormState {
  title: string;
  operation: 'alquiler' | 'venta';
  price: string;
  currency: CurrencyType;
  commonExpensesUYU: string;
  neighborhood: string;
  address: string;
  floor: string;
  bedrooms: string;
  bathrooms: string;
  areaM2: string;
  isNew: boolean;
  isDeal: boolean;
  guarantees: GuaranteeType[];
  amenities: string[];
  newAmenity: string;
  description: string;
  images: string[];
  mapX: string;
  mapY: string;
}

export interface Ios26SelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface Ios26SelectProps {
  value: string;
  options: Ios26SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  invalid?: boolean;
  leadingIcon?: React.ReactNode;
}

interface DropdownCoords {
  top: number;
  left: number;
  width: number;
}

const SCROLLBAR_HIDDEN_CLASS =
  '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden';

export const Ios26Select: React.FC<Ios26SelectProps> = ({
  value,
  options,
  onChange,
  placeholder = 'Seleccionar...',
  ariaLabel,
  invalid = false,
  leadingIcon,
}) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<DropdownCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    setCoords({
      top: rect.bottom + 8,
      left: rect.left,
      width: rect.width,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [open, updatePosition]);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const menuPortal =
    open && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              zIndex: 9999,
            }}
            className={`max-h-60 overflow-y-auto no-scrollbar-mobile ${SCROLLBAR_HIDDEN_CLASS} p-1.5 rounded-3xl border border-slate-200/90 dark:border-white/15 bg-white/98 dark:bg-slate-900/98 backdrop-blur-xl shadow-2xl`}
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault();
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
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => {
          if (!open) updatePosition();
          setOpen((prev) => !prev);
        }}
        className={`w-full px-3.5 py-2.5 rounded-2xl border text-sm font-medium flex items-center justify-between gap-2 text-left transition-colors duration-150 cursor-pointer ${
          invalid
            ? 'border-rose-500 ring-2 ring-rose-500/25 bg-rose-50/40 dark:bg-rose-950/20 text-slate-900 dark:text-white'
            : open
              ? 'border-accent ring-2 ring-accent/30 bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
              : 'border-slate-200 dark:border-white/12 bg-slate-50/90 dark:bg-slate-800/80 text-slate-900 dark:text-white hover:border-accent/50'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {leadingIcon}
          <span
            className={`truncate ${
              selectedOption
                ? 'text-slate-900 dark:text-white'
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
      {menuPortal}
    </>
  );
};

const APARTMENTS_BUCKET = 'apartments';
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

const parseCleanInt = (raw: string, fallback = 0): number => {
  const digits = raw.replace(/[^\d-]/g, '');
  if (!digits || digits === '-') return fallback;
  const n = Number(digits);
  return Number.isFinite(n) ? Math.round(n) : fallback;
};

const extractStorageObjectPath = (publicUrl: string): string | null => {
  try {
    const marker = `/storage/v1/object/public/${APARTMENTS_BUCKET}/`;
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return null;
    return decodeURIComponent(publicUrl.slice(idx + marker.length));
  } catch {
    return null;
  }
};

const buildEditState = (apt: Apartment): EditFormState => {
  const aptWithExtras = apt as Apartment & {
    bathrooms?: number;
    is_new?: boolean;
    is_deal?: boolean;
    common_expenses_uyu?: number;
    area_m2?: number;
    map_x?: number;
    map_y?: number;
  };

  return {
    title: apt.title ?? '',
    operation: apt.operation === 'venta' ? 'venta' : 'alquiler',
    price: String(apt.price ?? ''),
    currency: apt.currency === 'USD' ? 'USD' : 'UYU',
    commonExpensesUYU: String(
      apt.commonExpensesUYU ?? aptWithExtras.common_expenses_uyu ?? 0
    ),
    neighborhood: apt.neighborhood ?? MONTEVIDEO_NEIGHBORHOODS[0] ?? 'Pocitos',
    address: apt.address ?? '',
    floor: String(apt.floor ?? 1),
    bedrooms: String(apt.bedrooms ?? 1),
    bathrooms: String(aptWithExtras.bathrooms ?? 1),
    areaM2: String(apt.areaM2 ?? aptWithExtras.area_m2 ?? 0),
    isNew: Boolean(apt.isNew ?? aptWithExtras.is_new ?? false),
    isDeal: Boolean(apt.isDeal ?? aptWithExtras.is_deal ?? false),
    guarantees: Array.isArray(apt.guarantees) ? [...apt.guarantees] : [],
    amenities: Array.isArray(apt.amenities) ? [...apt.amenities] : [],
    newAmenity: '',
    description: apt.description ?? '',
    images: Array.isArray(apt.images) ? [...apt.images] : [],
    mapX: String(aptWithExtras.map_x ?? 50),
    mapY: String(aptWithExtras.map_y ?? 50),
  };
};

export const AptDetailsView: React.FC<AptDetailsViewProps> = ({
  apartment,
  currentUserId,
  onBack,
  onStartChat,
  onAddCommunityNote,
  onUpdateApartment,
  onDeleteApartment,
  onRefreshApartment,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastCounterRef = useRef(0);

  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [localPatch, setLocalPatch] = useState<Partial<Apartment> | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<EditFormState>(() => buildEditState(apartment));
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);

  const [viewSlideIdx, setViewSlideIdx] = useState(0);
  const [editSlideIdx, setEditSlideIdx] = useState(0);

  const [noteInput, setNoteInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const neighborhoodOptions = useMemo<Ios26SelectOption[]>(
    () =>
      MONTEVIDEO_NEIGHBORHOODS.map((hood) => ({
        value: hood,
        label: hood,
        hint: 'Montevideo',
      })),
    []
  );

  const activeApartment = useMemo(
    () => (localPatch ? { ...apartment, ...localPatch } : apartment),
    [apartment, localPatch]
  );

  const showToast = (type: 'success' | 'error', message: string) => {
    toastCounterRef.current += 1;
    setFeedback({ id: toastCounterRef.current, type, message });
  };

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => {
      setFeedback(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    setLocalPatch(null);
    setForm(buildEditState(apartment));
    setIsEditing(false);
    setShowDeleteConfirm(false);
    setViewSlideIdx(0);
    setEditSlideIdx(0);
  }, [apartment]);

  useEffect(() => {
    if (currentUserId !== undefined) return;
    let active = true;
    supabase?.auth
      ?.getUser()
      .then(({ data }) => {
        if (active) setAuthUserId(data?.user?.id ?? null);
      })
      .catch(() => {
        if (active) setAuthUserId(null);
      });
    return () => {
      active = false;
    };
  }, [currentUserId]);

  const effectiveUserId = currentUserId ?? authUserId;
  const isOwner = useMemo(() => {
    const sellerId = activeApartment.seller?.id;
    if (!sellerId || !effectiveUserId) return false;
    return String(sellerId) === String(effectiveUserId);
  }, [activeApartment.seller?.id, effectiveUserId]);

  const viewImages = Array.isArray(activeApartment.images)
    ? activeApartment.images
    : [];

  useEffect(() => {
    if (viewSlideIdx >= viewImages.length && viewImages.length > 0) {
      setViewSlideIdx(viewImages.length - 1);
    } else if (viewImages.length === 0) {
      setViewSlideIdx(0);
    }
  }, [viewImages.length, viewSlideIdx]);

  useEffect(() => {
    if (editSlideIdx >= form.images.length && form.images.length > 0) {
      setEditSlideIdx(form.images.length - 1);
    } else if (form.images.length === 0) {
      setEditSlideIdx(0);
    }
  }, [form.images.length, editSlideIdx]);

  const handleManualRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      if (onRefreshApartment) {
        await onRefreshApartment(activeApartment.id);
      } else if (supabase) {
        const { data, error } = await supabase
          .from('apartments')
          .select('*')
          .eq('id', activeApartment.id)
          .single();

        if (!error && data) {
          const refreshedPatch: Partial<Apartment> & Record<string, unknown> = {
            title: data.title,
            neighborhood: data.neighborhood,
            address: data.address,
            operation: data.operation,
            price: data.price,
            currency: data.currency,
            commonExpensesUYU: data.common_expenses_uyu,
            bedrooms: data.bedrooms,
            bathrooms: data.bathrooms,
            areaM2: data.area_m2,
            floor: data.floor,
            isNew: data.is_new,
            isDeal: data.is_deal,
            guarantees: data.guarantees,
            amenities: data.amenities,
            description: data.description,
            images: data.images,
            map_x: data.map_x,
            map_y: data.map_y,
          };
          setLocalPatch(refreshedPatch);
          setForm(buildEditState({ ...activeApartment, ...refreshedPatch }));
          if (onUpdateApartment) {
            await onUpdateApartment(activeApartment.id, refreshedPatch);
          }
        }
      }
      showToast('success', 'Vista actualizada.');
    } catch {
      showToast('error', 'No se pudo actualizar la publicación.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const toggleGuarantee = (g: GuaranteeType) => {
    setForm((prev) => ({
      ...prev,
      guarantees: prev.guarantees.includes(g)
        ? prev.guarantees.filter((item) => item !== g)
        : [...prev.guarantees, g],
    }));
  };

  const handleAddAmenity = () => {
    const clean = form.newAmenity.trim();
    if (!clean) return;
    if (!form.amenities.includes(clean)) {
      setForm((prev) => ({
        ...prev,
        amenities: [...prev.amenities, clean],
        newAmenity: '',
      }));
    } else {
      setForm((prev) => ({ ...prev, newAmenity: '' }));
    }
  };

  const handleRemoveAmenity = (am: string) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.filter((item) => item !== am),
    }));
  };

  const handlePickDeviceImage = () => {
    if (isUploadingImage) return;
    fileInputRef.current?.click();
  };

  const handleDeviceFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('error', 'Seleccioná un archivo de imagen válido.');
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      showToast('error', 'La imagen supera los 8 MB. Elegí una más liviana.');
      return;
    }

    if (!supabase) {
      showToast('error', 'No hay conexión disponible con Supabase.');
      return;
    }

    setIsUploadingImage(true);
    try {
      const ext = (file.name.split('.').pop() || 'jpg')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
      const safeExt = ext || 'jpg';
      const uniqueId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const ownerPrefix = effectiveUserId || activeApartment.seller?.id || 'public';
      const filePath = `${ownerPrefix}/${activeApartment.id}/${uniqueId}.${safeExt}`;

      const { error: uploadError } = await supabase.storage
        .from(APARTMENTS_BUCKET)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) {
        showToast(
          'error',
          uploadError.message || 'No se pudo subir la foto a Supabase Storage.'
        );
        return;
      }

      const { data: urlData } = supabase.storage
        .from(APARTMENTS_BUCKET)
        .getPublicUrl(filePath);

      if (!urlData?.publicUrl) {
        showToast('error', 'No se pudo obtener la URL pública de la foto.');
        return;
      }

      setForm((prev) => {
        const nextImages = [...prev.images, urlData.publicUrl];
        setEditSlideIdx(nextImages.length - 1);
        return { ...prev, images: nextImages };
      });
      showToast('success', 'Foto subida a Supabase Storage.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'Error al subir la foto desde el dispositivo.'
      );
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleRemoveImage = async (idx: number) => {
    const targetUrl = form.images[idx];
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));

    if (!targetUrl || !supabase) return;
    const objectPath = extractStorageObjectPath(targetUrl);
    if (!objectPath) return;

    try {
      await supabase.storage.from(APARTMENTS_BUCKET).remove([objectPath]);
    } catch {
      // No bloqueamos quitar la foto de la publicación si falla el borrado en storage
    }
  };

  const handleCancelEdit = () => {
    setForm(buildEditState(activeApartment));
    setIsEditing(false);
    setShowDeleteConfirm(false);
    setFeedback(null);
  };

  const handleConfirmDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);

    try {
      if (supabase) {
        const { error } = await supabase
          .from('apartments')
          .delete()
          .eq('id', activeApartment.id);

        if (error) {
          showToast(
            'error',
            error.message || 'No se pudo eliminar la publicación.'
          );
          setIsDeleting(false);
          return;
        }

        const storagePaths = viewImages
          .map(extractStorageObjectPath)
          .filter((p): p is string => Boolean(p));
        if (storagePaths.length > 0) {
          await supabase.storage.from(APARTMENTS_BUCKET).remove(storagePaths);
        }
      }

      if (onDeleteApartment) {
        await onDeleteApartment(activeApartment.id);
      } else if (onRefreshApartment) {
        await onRefreshApartment(activeApartment.id);
      }

      setShowDeleteConfirm(false);
      onBack();
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al eliminar la publicación.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || isUploadingImage || isDeleting) return;

    const priceInt = parseCleanInt(form.price, -1);
    const expensesInt = Math.max(0, parseCleanInt(form.commonExpensesUYU, 0));
    const bedroomsInt = Math.max(0, parseCleanInt(form.bedrooms, 1));
    const bathroomsInt = Math.max(0, parseCleanInt(form.bathrooms, 1));
    const areaInt = Math.max(0, parseCleanInt(form.areaM2, 0));
    const floorInt = parseCleanInt(form.floor, 1);
    const mapXInt = Math.max(0, Math.min(100, parseCleanInt(form.mapX, 50)));
    const mapYInt = Math.max(0, Math.min(100, parseCleanInt(form.mapY, 50)));

    if (!form.title.trim()) {
      showToast('error', 'Escribí un título para la publicación.');
      return;
    }
    if (priceInt <= 0) {
      showToast('error', 'El precio debe ser un número mayor a 0.');
      return;
    }
    if (!form.address.trim()) {
      showToast('error', 'Indicá la dirección de la propiedad.');
      return;
    }

    const pendingAmenity = form.newAmenity.trim();
    const finalAmenities =
      pendingAmenity && !form.amenities.includes(pendingAmenity)
        ? [...form.amenities, pendingAmenity]
        : form.amenities;

    const dbRow = {
      title: form.title.trim(),
      neighborhood: form.neighborhood,
      address: form.address.trim(),
      operation: form.operation,
      price: priceInt,
      currency: form.currency,
      common_expenses_uyu: expensesInt,
      bedrooms: bedroomsInt,
      bathrooms: bathroomsInt,
      area_m2: areaInt,
      floor: floorInt,
      is_new: form.isNew,
      is_deal: form.isDeal,
      guarantees: form.guarantees,
      amenities: finalAmenities,
      description: form.description.trim(),
      images: form.images,
      map_x: mapXInt,
      map_y: mapYInt,
    };

    const appPatch: Partial<Apartment> & Record<string, unknown> = {
      title: dbRow.title,
      neighborhood: dbRow.neighborhood,
      address: dbRow.address,
      operation: dbRow.operation,
      price: dbRow.price,
      currency: dbRow.currency,
      commonExpensesUYU: dbRow.common_expenses_uyu,
      common_expenses_uyu: dbRow.common_expenses_uyu,
      bedrooms: dbRow.bedrooms,
      bathrooms: dbRow.bathrooms,
      areaM2: dbRow.area_m2,
      area_m2: dbRow.area_m2,
      floor: dbRow.floor,
      isNew: dbRow.is_new,
      is_new: dbRow.is_new,
      isDeal: dbRow.is_deal,
      is_deal: dbRow.is_deal,
      guarantees: dbRow.guarantees,
      amenities: dbRow.amenities,
      description: dbRow.description,
      images: dbRow.images,
      map_x: dbRow.map_x,
      map_y: dbRow.map_y,
    };

    setIsSaving(true);

    try {
      if (!supabase) {
        showToast('error', 'No hay conexión disponible con Supabase.');
        return;
      }

      const { data: updatedRows, error } = await supabase
        .from('apartments')
        .update(dbRow)
        .eq('id', activeApartment.id)
        .select('id, images');

      if (error) {
        showToast(
          'error',
          error.message || 'No se pudieron guardar los cambios en Supabase.'
        );
        return;
      }

      if (!updatedRows || updatedRows.length === 0) {
        showToast(
          'error',
          'No se actualizó ninguna fila en Supabase (revisá permisos RLS).'
        );
        return;
      }

      setLocalPatch((prev) => ({ ...(prev ?? {}), ...appPatch }));
      setViewSlideIdx(0);

      if (onUpdateApartment) {
        await onUpdateApartment(activeApartment.id, appPatch);
      }
      if (onRefreshApartment) {
        await onRefreshApartment(activeApartment.id);
      }

      setIsEditing(false);
      showToast('success', '¡Publicación actualizada!');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al intentar guardar.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onAddCommunityNote(activeApartment.id, trimmed);
      setNoteInput('');
      showToast('success', 'Aporte de la zona publicado.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'No se pudo enviar tu aporte en este momento.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappUrl = activeApartment.seller?.phone
    ? `https://wa.me/${activeApartment.seller.phone}?text=${encodeURIComponent(
        `Hola ${activeApartment.seller.name}, vi tu publicación "${activeApartment.title}" en Rentio.`
      )}`
    : null;

  const displayCurrency = isEditing ? form.currency : activeApartment.currency;
  const displayPrice = isEditing
    ? Math.max(0, parseCleanInt(form.price, 0))
    : activeApartment.price;
  const displayExpenses = isEditing
    ? Math.max(0, parseCleanInt(form.commonExpensesUYU, 0))
    : activeApartment.commonExpensesUYU;

  const formattedMainPrice =
    displayCurrency === 'UYU'
      ? `$U ${displayPrice.toLocaleString('es-UY')}`
      : `US$ ${displayPrice.toLocaleString('en-US')}`;

  return (
    <div className="animate-rentio-view space-y-6 pb-24">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleDeviceFileChange}
        className="hidden"
      />

      {/* Confirmación para eliminar publicación — centrada arriba */}
      {showDeleteConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-apt-title"
          onClick={() => {
            if (!isDeleting) setShowDeleteConfirm(false);
          }}
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20 sm:pt-24 bg-slate-950/55 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-rentio-popover w-full max-w-md rounded-[28px] border border-slate-200/80 dark:border-white/15 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </span>
              <div className="space-y-1">
                <h2
                  id="delete-apt-title"
                  className="text-base font-bold text-slate-900 dark:text-white"
                >
                  ¿Eliminar publicación?
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Se borrará{' '}
                  <strong className="text-slate-900 dark:text-white">
                    “{activeApartment.title}”
                  </strong>{' '}
                  de forma permanente. Esta acción no se puede deshacer.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 rounded-full border border-slate-200 dark:border-white/12 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60 active:scale-95 transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold shadow-sm disabled:opacity-60 active:scale-95 transition-all cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Eliminando...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" /> Sí, eliminar
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notificación flotante con auto-cierre */}
      {feedback && (
        <div
          key={feedback.id}
          role="status"
          className="fixed top-4 inset-x-4 sm:inset-x-auto sm:right-5 sm:max-w-sm z-50 pointer-events-auto animate-rentio-card"
        >
          <div
            className={`rounded-2xl border px-4 py-3 backdrop-blur-xl shadow-xl flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold ${
              feedback.type === 'success'
                ? 'border-emerald-500/35 bg-emerald-50/95 dark:bg-emerald-950/90 text-emerald-800 dark:text-emerald-200'
                : 'border-rose-500/35 bg-rose-50/95 dark:bg-rose-950/90 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Cerrar aviso"
              className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Barra superior: Volver + Actualizar / Editar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/75 backdrop-blur-xl text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-accent/50 hover:text-accent active:scale-95 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Volver
        </button>

        <div className="flex items-center gap-2">
          {!isEditing && (
            <button
              type="button"
              disabled={isRefreshing}
              onClick={handleManualRefresh}
              aria-label="Actualizar publicación"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/75 backdrop-blur-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-accent/50 hover:text-accent disabled:opacity-60 active:scale-95 transition-all cursor-pointer"
            >
              <RotateCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Actualizar</span>
            </button>
          )}

          {isOwner && !isEditing && (
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setShowDeleteConfirm(false);
                setForm(buildEditState(activeApartment));
                setEditSlideIdx(0);
                setIsEditing(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent-soft hover:bg-accent text-accent hover:text-accent-ink text-xs sm:text-sm font-semibold active:scale-95 transition-all cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" /> Editar publicación
            </button>
          )}
        </div>
      </div>

      {isEditing ? (
        /* ================= MODO EDICIÓN VISUAL ESTILO iOS ================= */
        <form onSubmit={handleSaveEdit} className="space-y-5">
          {/* Header flotante de edición */}
          <div className="rounded-[28px] border border-accent/30 bg-white/90 dark:bg-slate-900/85 backdrop-blur-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-accent">
                Modo edición
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                Personalizá tu publicación
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSaving || isUploadingImage || isDeleting}
                onClick={() => setShowDeleteConfirm(true)}
                aria-label="Eliminar publicación"
                title="Eliminar publicación"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-sm disabled:opacity-60 active:scale-95 transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={isSaving || isUploadingImage || isDeleting}
                onClick={handleCancelEdit}
                className="px-4 py-2 rounded-full border border-slate-200 dark:border-white/12 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 disabled:opacity-60 active:scale-95 transition-all cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={isSaving || isUploadingImage || isDeleting}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-accent hover:bg-accent-hover text-accent-ink text-xs sm:text-sm font-semibold shadow-sm disabled:opacity-60 active:scale-95 transition-all cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Guardando...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" /> Guardar
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 1. Esencia: Operación, Título y Descripción */}
          <div className="rounded-[30px] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Tipo de publicación
              </span>
              <div className="inline-flex p-1 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-800/80">
                {(['alquiler', 'venta'] as const).map((op) => {
                  const active = form.operation === op;
                  return (
                    <button
                      key={op}
                      type="button"
                      onClick={() => setForm({ ...form, operation: op })}
                      className={`px-4 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer ${
                        active
                          ? 'bg-accent text-accent-ink shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                      }`}
                    >
                      {op}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Título atractivo
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ej. Luminoso 2 dormitorios con balcón al frente"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50/90 dark:bg-slate-800/80 text-sm sm:text-base font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Descripción
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Contá cómo es la luz natural, ventilación, entorno o detalles clave..."
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50/90 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
            </div>
          </div>

          {/* 2. Valor y gastos */}
          <div className="rounded-[30px] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Precio y gastos
              </span>
              <div className="inline-flex p-1 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-800/80">
                {(['UYU', 'USD'] as const).map((curr) => {
                  const active = form.currency === curr;
                  return (
                    <button
                      key={curr}
                      type="button"
                      onClick={() => setForm({ ...form, currency: curr })}
                      className={`px-3.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-accent text-accent-ink shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                      }`}
                    >
                      {curr === 'UYU' ? '$U' : 'US$'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/50 p-3.5">
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
                  Precio ({form.currency === 'USD' ? 'US$' : '$U'})
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full bg-transparent text-xl font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/50 p-3.5">
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
                  Gastos comunes ($U)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.commonExpensesUYU}
                  onChange={(e) =>
                    setForm({ ...form, commonExpensesUYU: e.target.value })
                  }
                  className="w-full bg-transparent text-xl font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 3. Ambientes y medidas */}
          <div className="rounded-[30px] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-5 sm:p-6 space-y-4">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Dimensiones y ambientes
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/50 p-3">
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Dormitorios
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.bedrooms}
                  onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                  className="w-full bg-transparent text-lg font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/50 p-3">
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Baños
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.bathrooms}
                  onChange={(e) =>
                    setForm({ ...form, bathrooms: e.target.value })
                  }
                  className="w-full bg-transparent text-lg font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/50 p-3">
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Área (m²)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.areaM2}
                  onChange={(e) => setForm({ ...form, areaM2: e.target.value })}
                  className="w-full bg-transparent text-lg font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/50 p-3">
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Piso
                </label>
                <input
                  type="number"
                  value={form.floor}
                  onChange={(e) => setForm({ ...form, floor: e.target.value })}
                  className="w-full bg-transparent text-lg font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 4. Ubicación y coordenadas en mapa */}
          <div className="rounded-[30px] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-5 sm:p-6 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-accent" /> Ubicación y mapa
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Barrio
                </span>
                <Ios26Select
                  ariaLabel="Seleccionar barrio"
                  value={form.neighborhood}
                  placeholder="Seleccioná un barrio"
                  options={neighborhoodOptions}
                  onChange={(hood) => setForm({ ...form, neighborhood: hood })}
                  leadingIcon={
                    <MapPin className="w-4 h-4 text-accent shrink-0" />
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Dirección
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Ej. Bvar. España 2480"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50/90 dark:bg-slate-800/80 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Mapa X (0–100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={form.mapX}
                  onChange={(e) => setForm({ ...form, mapX: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50/90 dark:bg-slate-800/80 text-sm font-semibold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Mapa Y (0–100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={form.mapY}
                  onChange={(e) => setForm({ ...form, mapY: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50/90 dark:bg-slate-800/80 text-sm font-semibold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40"
                />
              </div>
            </div>
          </div>

          {/* 5. Etiquetas, garantías y comodidades */}
          <div className="rounded-[30px] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, isNew: !prev.isNew }))}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${
                  form.isNew
                    ? 'bg-accent text-accent-ink border-accent'
                    : 'border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" /> Marcar como Nuevo
              </button>

              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({ ...prev, isDeal: !prev.isDeal }))
                }
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${
                  form.isDeal
                    ? 'bg-accent text-accent-ink border-accent'
                    : 'border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Tag className="w-3.5 h-3.5" /> Destacar oportunidad
              </button>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Garantías aceptadas
              </span>
              <div className="flex flex-wrap gap-2">
                {URUGUAY_GUARANTEES.map((g) => {
                  const active = form.guarantees.includes(g);
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => toggleGuarantee(g)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer active:scale-95 ${
                        active
                          ? 'bg-accent text-accent-ink border-accent'
                          : 'border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-accent/50'
                      }`}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Comodidades
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.newAmenity}
                  onChange={(e) =>
                    setForm({ ...form, newAmenity: e.target.value })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddAmenity();
                    }
                  }}
                  placeholder="Agregar comodidad (ej. Parrillero, Portería)..."
                  className="flex-1 px-3.5 py-2 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50/90 dark:bg-slate-800/80 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/40"
                />
                <button
                  type="button"
                  onClick={handleAddAmenity}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-2xl bg-accent-soft hover:bg-accent text-accent hover:text-accent-ink text-xs font-semibold active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Sumar
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {form.amenities.map((am) => (
                  <span
                    key={am}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    {am}
                    <button
                      type="button"
                      onClick={() => handleRemoveAmenity(am)}
                      aria-label={`Quitar ${am}`}
                      className="text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 6. Carrusel de Fotografías en edición + carga desde dispositivo */}
          <div className="rounded-[30px] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-accent" /> Fotografías
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {form.images.length} {form.images.length === 1 ? 'foto' : 'fotos'}
              </span>
            </div>

            {form.images.length > 0 ? (
              <div className="space-y-3">
                <div className="relative rounded-[24px] overflow-hidden border border-slate-200 dark:border-white/10 h-60 sm:h-72 bg-slate-100 dark:bg-slate-800">
                  <img
                    src={form.images[editSlideIdx] ?? form.images[0]}
                    alt={`Foto ${editSlideIdx + 1}`}
                    className="w-full h-full object-cover"
                  />

                  {form.images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setEditSlideIdx((prev) =>
                            prev === 0 ? form.images.length - 1 : prev - 1
                          )
                        }
                        aria-label="Foto anterior"
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full backdrop-blur-md bg-slate-950/65 hover:bg-slate-950/85 text-white border border-white/15 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setEditSlideIdx((prev) =>
                            prev === form.images.length - 1 ? 0 : prev + 1
                          )
                        }
                        aria-label="Foto siguiente"
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full backdrop-blur-md bg-slate-950/65 hover:bg-slate-950/85 text-white border border-white/15 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => handleRemoveImage(editSlideIdx)}
                    aria-label="Eliminar foto actual"
                    className="absolute top-3 right-3 px-3 py-1.5 rounded-full backdrop-blur-md bg-slate-950/75 hover:bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Quitar
                  </button>

                  <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-md bg-slate-950/65 text-white tabular-nums">
                    {editSlideIdx + 1} / {form.images.length}
                  </span>
                </div>

                {/* Miniaturas + botón + */}
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {form.images.map((src, idx) => (
                    <button
                      key={src + idx}
                      type="button"
                      onClick={() => setEditSlideIdx(idx)}
                      className={`relative w-16 h-14 rounded-2xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                        idx === editSlideIdx
                          ? 'border-accent scale-[1.03]'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={src}
                        alt={`Miniatura ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={isUploadingImage}
                    onClick={handlePickDeviceImage}
                    aria-label="Agregar foto desde el dispositivo"
                    className="w-16 h-14 rounded-2xl border-2 border-dashed border-slate-300 dark:border-white/15 hover:border-accent bg-slate-50/70 dark:bg-slate-800/45 hover:bg-accent-soft/40 text-accent shrink-0 flex items-center justify-center active:scale-95 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {isUploadingImage ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Plus className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={isUploadingImage}
                onClick={handlePickDeviceImage}
                className="w-full rounded-[24px] border-2 border-dashed border-slate-300 dark:border-white/15 hover:border-accent bg-slate-50/70 dark:bg-slate-800/45 hover:bg-accent-soft/40 h-52 flex flex-col items-center justify-center gap-2.5 text-slate-700 dark:text-slate-200 hover:text-accent disabled:opacity-60 active:scale-[0.99] transition-all cursor-pointer"
              >
                {isUploadingImage ? (
                  <>
                    <Loader2 className="w-7 h-7 animate-spin text-accent" />
                    <span className="text-xs sm:text-sm font-semibold">
                      Subiendo foto...
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-12 h-12 rounded-2xl bg-accent-soft text-accent flex items-center justify-center">
                      <Plus className="w-6 h-6" />
                    </span>
                    <span className="text-xs sm:text-sm font-semibold">
                      Agregar foto desde el dispositivo
                    </span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Botón inferior de guardado */}
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isSaving || isUploadingImage || isDeleting}
              onClick={handleCancelEdit}
              className="px-5 py-3 rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/70 disabled:opacity-60 active:scale-95 transition-all cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploadingImage || isDeleting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-accent hover:bg-accent-hover text-accent-ink text-xs sm:text-sm font-semibold shadow-md disabled:opacity-60 active:scale-95 transition-all cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Guardando en Supabase...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" /> Guardar cambios
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* ================= VISTA NORMAL DE DETALLES ================= */
        <>
          {/* Carrusel de fotos con flechas izquierda y derecha */}
          {viewImages.length > 0 && (
            <div className="space-y-2.5">
              <div className="relative rounded-[28px] overflow-hidden border border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-slate-900/70 h-64 sm:h-80 shadow-[0_10px_32px_rgb(15,23,42,0.05)] dark:shadow-[0_14px_36px_rgb(0,0,0,0.35)]">
                <img
                  src={viewImages[viewSlideIdx] ?? viewImages[0]}
                  alt={`${activeApartment.title} ${viewSlideIdx + 1}`}
                  className="w-full h-full object-cover transition-all duration-300"
                />

                {viewImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setViewSlideIdx((prev) =>
                          prev === 0 ? viewImages.length - 1 : prev - 1
                        )
                      }
                      aria-label="Foto anterior"
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full backdrop-blur-md bg-slate-950/60 hover:bg-slate-950/80 text-white border border-white/15 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setViewSlideIdx((prev) =>
                          prev === viewImages.length - 1 ? 0 : prev + 1
                        )
                      }
                      aria-label="Foto siguiente"
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full backdrop-blur-md bg-slate-950/60 hover:bg-slate-950/80 text-white border border-white/15 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}

                <span className="absolute bottom-3.5 right-3.5 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md bg-slate-950/65 text-white tabular-nums">
                  {viewSlideIdx + 1} / {viewImages.length}
                </span>
              </div>

              {viewImages.length > 1 && (
                <div className="flex items-center justify-center gap-1.5">
                  {viewImages.map((src, idx) => (
                    <button
                      key={src + idx}
                      type="button"
                      onClick={() => setViewSlideIdx(idx)}
                      aria-label={`Ir a foto ${idx + 1}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === viewSlideIdx
                          ? 'w-6 bg-accent'
                          : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="rounded-[30px] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-5 sm:p-6 space-y-5 shadow-[0_10px_32px_rgb(15,23,42,0.04)] dark:shadow-[0_14px_36px_rgb(0,0,0,0.32)]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-accent">
                  {activeApartment.operation} · Piso {activeApartment.floor}
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {activeApartment.title}
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-accent shrink-0" />
                  {activeApartment.address}, {activeApartment.neighborhood}
                </p>
              </div>

              <div className="sm:text-right">
                <p className="text-2xl sm:text-3xl font-bold tracking-tight text-accent tabular-nums">
                  {formattedMainPrice}
                </p>
                <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Gastos comunes: $U {displayExpenses.toLocaleString('es-UY')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
              <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800">
                {activeApartment.bedrooms}{' '}
                {activeApartment.bedrooms === 1 ? 'dormitorio' : 'dormitorios'}
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800">
                {activeApartment.areaM2} m²
              </span>
            </div>

            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
              {activeApartment.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-accent" /> Garantías aceptadas
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {activeApartment.guarantees.map((g) => (
                    <span
                      key={g}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-accent-soft text-accent"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Comodidades
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {activeApartment.amenities.map((am) => (
                    <span
                      key={am}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      {am}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200/70 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={activeApartment.seller.avatar}
                  alt={activeApartment.seller.name}
                  className="w-11 h-11 rounded-full object-cover ring-2 ring-white dark:ring-slate-900"
                />
                <div>
                  <p className="font-semibold text-sm text-slate-900 dark:text-white">
                    {activeApartment.seller.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    ★ {activeApartment.seller.rating.toFixed(1)} (
                    {activeApartment.seller.reviewsCount} reseñas)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onStartChat(activeApartment)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-accent hover:bg-accent-hover text-accent-ink text-xs sm:text-sm font-semibold active:scale-95 transition-all cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" /> Chat Rentio
                </button>

                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border border-slate-200/80 dark:border-white/12 bg-slate-50/90 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 hover:border-accent/50 hover:text-accent text-xs sm:text-sm font-semibold active:scale-95 transition-all"
                  >
                    <Phone className="w-4 h-4" /> WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Capa comunitaria de la cuadra / barrio */}
      <section className="rounded-[30px] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/75 backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-[0_10px_32px_rgb(15,23,42,0.04)] dark:shadow-[0_14px_36px_rgb(0,0,0,0.32)]">
        <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Datos de la zona y la comunidad
        </h2>

        <div className="space-y-2.5">
          {activeApartment.communityNotes.map((n) => (
            <div
              key={n.id}
              className="p-3.5 rounded-2xl border border-slate-200/60 dark:border-white/8 bg-slate-50/80 dark:bg-slate-800/65 text-xs sm:text-[13px] space-y-1 transition-colors hover:border-accent/35"
            >
              <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200">
                <span>
                  {n.author} · <span className="text-accent">{n.role}</span>
                </span>
                <span className="text-slate-400 font-normal tabular-nums">
                  {n.createdAt}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">{n.note}</p>
            </div>
          ))}
        </div>

        <form onSubmit={handleNoteSubmit} className="flex gap-2">
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            disabled={isSubmitting}
            placeholder="Aportá un dato útil sobre ruido, sol, transporte o cuadra..."
            className="flex-1 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-accent/40 disabled:opacity-60 transition-all"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            aria-label="Publicar aporte"
            className="px-4 py-2.5 rounded-2xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-accent-ink text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />{' '}
            {isSubmitting ? 'Enviando...' : 'Aportar'}
          </button>
        </form>
      </section>
    </div>
  );
};