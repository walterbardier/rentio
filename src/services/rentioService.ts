// src/services/rentioService.ts
import { supabase } from '../lib/supabase';
import { INITIAL_USER } from '../data/mockData';
import type {
  Apartment,
  ChatMessage,
  ChatThread,
  GuaranteeType,
  NeighborhoodSignal,
  SellerReview,
  UserProfile,
} from '../types/rentio';

interface ProfileRow {
  id: string;
  name: string;
  email: string | null;
  avatar: string | null;
  bio: string | null;
  neighborhood: string | null;
  phone: string | null;
  is_seller_mode: boolean;
  verified: boolean;
  rating: number | string;
  reviews_count: number;
}

interface ReviewRow {
  id: string;
  target_profile_id: string;
  author: string;
  rating: number | string;
  comment: string;
  created_label: string;
  tag: string | null;
}

interface ApartmentRow {
  id: string;
  title: string;
  neighborhood: string;
  address: string;
  operation: 'alquiler' | 'venta';
  price: number;
  currency: 'UYU' | 'USD';
  common_expenses_uyu: number;
  bedrooms: number;
  bathrooms: number;
  area_m2: number;
  floor: number;
  is_new: boolean;
  is_deal: boolean;
  guarantees: string[] | null;
  amenities: string[] | null;
  description: string;
  images: string[] | null;
  map_x: number;
  map_y: number;
  seller_id: string | null;
}

interface NoteRow {
  id: string;
  apartment_id: string;
  author: string;
  role: string;
  note: string;
  created_label: string;
}

interface ChatThreadRow {
  id: string;
  apartment_id: string;
  apartment_title: string;
  partner_name: string;
  partner_avatar: string;
  partner_phone: string | null;
  unread_count: number;
}

interface ChatMessageRow {
  id: string;
  thread_id: string;
  sender_id: string;
  text: string;
  timestamp_label: string;
}

function mapReview(row: ReviewRow): SellerReview {
  return {
    id: row.id,
    author: row.author,
    rating: Number(row.rating),
    comment: row.comment,
    date: row.created_label,
    tag: row.tag ?? 'Verificado',
  };
}

function buildFallbackSeller(sellerId: string | null): Apartment['seller'] {
  return {
    id: sellerId ?? 'seller',
    name: 'Anfitrión Rentio',
    avatar: '',
    phone: undefined,
    verified: true,
    rating: 5.0,
    reviewsCount: 0,
    reviews: [],
  };
}

export async function fetchProfileReviews(profileId: string): Promise<{
  reviews: SellerReview[];
  averageRating: number;
  totalCount: number;
}> {
  if (!profileId) {
    return { reviews: [], averageRating: 5.0, totalCount: 0 };
  }

  try {
    const { data, error } = await supabase
      .from('profile_reviews')
      .select('*')
      .eq('target_profile_id', profileId);

    if (error) {
      console.warn('[Rentio] No se pudieron cargar las reseñas del perfil:', error.message);
      return { reviews: [], averageRating: 5.0, totalCount: 0 };
    }

    const mapped = ((data as ReviewRow[] | null) ?? []).map(mapReview);
    const totalCount = mapped.length;
    const averageRating =
      totalCount > 0
        ? Number(
            (
              mapped.reduce(
                (acc, item) => acc + (Number.isFinite(item.rating) ? item.rating : 5),
                0
              ) / totalCount
            ).toFixed(1)
          )
        : 5.0;

    return {
      reviews: mapped,
      averageRating,
      totalCount,
    };
  } catch (err) {
    console.error('[Rentio] Excepción al obtener reseñas del perfil:', err);
    return { reviews: [], averageRating: 5.0, totalCount: 0 };
  }
}

export async function fetchUserProfile(userId = 'user-1'): Promise<UserProfile> {
  try {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      if (error) {
        console.warn('[Rentio] No se pudo cargar el perfil desde Supabase:', error.message);
      }
      return {
        ...INITIAL_USER,
        id: userId,
        avatar: '',
        reviews: [],
        reviewsCount: 0,
      };
    }

    const { data: reviews, error: reviewsError } = await supabase
      .from('profile_reviews')
      .select('*')
      .eq('target_profile_id', userId);

    if (reviewsError) {
      console.warn('[Rentio] No se pudieron cargar las reseñas del perfil:', reviewsError.message);
    }

    const p = profile as ProfileRow;
    const mappedReviews = (reviews as ReviewRow[] | null)?.map(mapReview) ?? [];

    return {
      id: p.id,
      name: p.name,
      email: p.email ?? INITIAL_USER.email,
      avatar: p.avatar ?? '',
      bio: p.bio ?? '',
      neighborhood: p.neighborhood ?? 'Cordón',
      phone: p.phone ?? '',
      isSellerMode: p.is_seller_mode,
      rating: Number(p.rating),
      reviewsCount: mappedReviews.length > 0 ? mappedReviews.length : p.reviews_count,
      reviews: mappedReviews,
    };
  } catch (err) {
    console.error('[Rentio] Excepción al obtener perfil:', err);
    return {
      ...INITIAL_USER,
      id: userId,
      avatar: '',
      reviews: [],
      reviewsCount: 0,
    };
  }
}

export async function updateUserProfile(
  userId: string,
  patch: Partial<
    Pick<
      UserProfile,
      'name' | 'bio' | 'neighborhood' | 'phone' | 'avatar' | 'isSellerMode'
    >
  >
): Promise<boolean> {
  const dbPatch: Record<string, unknown> = {};
  if (patch.name !== undefined) dbPatch.name = patch.name;
  if (patch.bio !== undefined) dbPatch.bio = patch.bio;
  if (patch.neighborhood !== undefined) dbPatch.neighborhood = patch.neighborhood;
  if (patch.phone !== undefined) dbPatch.phone = patch.phone;
  if (patch.avatar !== undefined) dbPatch.avatar = patch.avatar || null;
  if (patch.isSellerMode !== undefined) dbPatch.is_seller_mode = patch.isSellerMode;

  if (Object.keys(dbPatch).length === 0) return true;

  const { error } = await supabase
    .from('profiles')
    .update(dbPatch)
    .eq('id', userId);

  if (error) {
    console.error('[Rentio] Error al actualizar perfil en Supabase:', error.message);
    return false;
  }

  return true;
}

export async function fetchApartments(): Promise<Apartment[]> {
  try {
    const { data: aptRows, error } = await supabase
      .from('apartments')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[Rentio] Error al leer apartments desde Supabase:', error);
      return [];
    }

    if (!aptRows || aptRows.length === 0) {
      return [];
    }

    const rows = aptRows as ApartmentRow[];
    const aptIds = rows.map((r) => r.id);
    const sellerIds = Array.from(
      new Set(rows.map((r) => r.seller_id).filter((id): id is string => Boolean(id)))
    );

    const [{ data: noteRows }, { data: sellerRows }, { data: sellerReviewRows }] =
      await Promise.all([
        supabase.from('community_notes').select('*').in('apartment_id', aptIds),
        sellerIds.length > 0
          ? supabase.from('profiles').select('*').in('id', sellerIds)
          : Promise.resolve({ data: [] }),
        sellerIds.length > 0
          ? supabase.from('profile_reviews').select('*').in('target_profile_id', sellerIds)
          : Promise.resolve({ data: [] }),
      ]);

    const notesByApt = new Map<string, NeighborhoodSignal[]>();
    for (const n of (noteRows as NoteRow[] | null) ?? []) {
      const list = notesByApt.get(n.apartment_id) ?? [];
      list.push({
        id: n.id,
        author: n.author,
        role: n.role,
        note: n.note,
        createdAt: n.created_label,
      });
      notesByApt.set(n.apartment_id, list);
    }

    const reviewsByProfile = new Map<string, SellerReview[]>();
    for (const rev of (sellerReviewRows as ReviewRow[] | null) ?? []) {
      const list = reviewsByProfile.get(rev.target_profile_id) ?? [];
      list.push(mapReview(rev));
      reviewsByProfile.set(rev.target_profile_id, list);
    }

    const sellersById = new Map<string, Apartment['seller']>();
    for (const s of (sellerRows as ProfileRow[] | null) ?? []) {
      const profileReviews = reviewsByProfile.get(s.id) ?? [];
      sellersById.set(s.id, {
        id: s.id,
        name: s.name,
        avatar: s.avatar ?? '',
        phone: s.phone ?? undefined,
        verified: s.verified,
        rating: Number(s.rating),
        reviewsCount: profileReviews.length > 0 ? profileReviews.length : s.reviews_count,
        reviews: profileReviews,
      });
    }

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      neighborhood: row.neighborhood,
      address: row.address,
      operation: row.operation,
      price: row.price,
      currency: row.currency,
      commonExpensesUYU: row.common_expenses_uyu,
      bedrooms: row.bedrooms,
      bathrooms: row.bathrooms,
      areaM2: row.area_m2,
      floor: row.floor,
      isNew: row.is_new,
      isDeal: row.is_deal,
      guarantees: (row.guarantees ?? []) as GuaranteeType[],
      amenities: row.amenities ?? [],
      description: row.description,
      images: row.images ?? [],
      mapCoords: { x: row.map_x, y: row.map_y },
      seller: (row.seller_id && sellersById.get(row.seller_id)) || buildFallbackSeller(row.seller_id),
      communityNotes: notesByApt.get(row.id) ?? [],
    }));
  } catch (err) {
    console.error('[Rentio] Excepción en fetchApartments:', err);
    return [];
  }
}

export async function createApartment(
  apt: Omit<Apartment, 'id' | 'seller' | 'communityNotes'>,
  sellerId = 'user-1'
): Promise<Apartment | null> {
  const newId = `apt-${Date.now()}`;

  const { error } = await supabase.from('apartments').insert({
    id: newId,
    title: apt.title,
    neighborhood: apt.neighborhood,
    address: apt.address,
    operation: apt.operation,
    price: apt.price,
    currency: apt.currency,
    common_expenses_uyu: apt.commonExpensesUYU,
    bedrooms: apt.bedrooms,
    bathrooms: apt.bathrooms,
    area_m2: apt.areaM2,
    floor: apt.floor,
    is_new: apt.isNew ?? true,
    is_deal: apt.isDeal ?? false,
    guarantees: apt.guarantees,
    amenities: apt.amenities,
    description: apt.description,
    images: apt.images,
    map_x: apt.mapCoords.x,
    map_y: apt.mapCoords.y,
    seller_id: sellerId,
  });

  if (error) {
    console.error('[Rentio] Error al crear apartamento en Supabase:', error.message);
    return null;
  }

  const { data: sellerProfile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', sellerId)
    .maybeSingle();

  const seller: Apartment['seller'] = sellerProfile
    ? {
        id: (sellerProfile as ProfileRow).id,
        name: (sellerProfile as ProfileRow).name,
        avatar: (sellerProfile as ProfileRow).avatar ?? '',
        phone: (sellerProfile as ProfileRow).phone ?? undefined,
        verified: (sellerProfile as ProfileRow).verified,
        rating: Number((sellerProfile as ProfileRow).rating),
        reviewsCount: (sellerProfile as ProfileRow).reviews_count,
        reviews: [],
      }
    : buildFallbackSeller(sellerId);

  return {
    ...apt,
    id: newId,
    seller,
    communityNotes: [],
  };
}

export async function addCommunityNote(
  apartmentId: string,
  note: Omit<NeighborhoodSignal, 'id' | 'createdAt'>
): Promise<NeighborhoodSignal | null> {
  const newNote: NeighborhoodSignal = {
    id: `note-${Date.now()}`,
    author: note.author,
    role: note.role,
    note: note.note,
    createdAt: 'Ahora mismo',
  };

  const { error } = await supabase.from('community_notes').insert({
    id: newNote.id,
    apartment_id: apartmentId,
    author: newNote.author,
    role: newNote.role,
    note: newNote.note,
    created_label: newNote.createdAt,
  });

  if (error) {
    console.error('[Rentio] Error al guardar nota comunitaria:', error.message);
    return null;
  }

  return newNote;
}

export async function fetchChats(): Promise<ChatThread[]> {
  try {
    const [{ data: threads, error: threadError }, { data: messages, error: msgError }] =
      await Promise.all([
        supabase.from('chat_threads').select('*').order('created_at', { ascending: false }),
        supabase.from('chat_messages').select('*').order('created_at', { ascending: true }),
      ]);

    if (threadError || msgError) {
      console.warn('[Rentio] Error al cargar chats desde Supabase:', threadError?.message || msgError?.message);
      return [];
    }

    if (!threads || threads.length === 0) {
      return [];
    }

    const messagesByThread = new Map<string, ChatMessage[]>();
    for (const m of (messages as ChatMessageRow[] | null) ?? []) {
      const list = messagesByThread.get(m.thread_id) ?? [];
      list.push({
        id: m.id,
        senderId: m.sender_id as 'me' | 'them',
        text: m.text,
        timestamp: m.timestamp_label,
      });
      messagesByThread.set(m.thread_id, list);
    }

    return (threads as ChatThreadRow[]).map((t) => ({
      id: t.id,
      apartmentId: t.apartment_id,
      apartmentTitle: t.apartment_title,
      partnerName: t.partner_name,
      partnerAvatar: t.partner_avatar,
      partnerPhone: t.partner_phone ?? undefined,
      unreadCount: t.unread_count,
      messages: messagesByThread.get(t.id) ?? [],
    }));
  } catch (err) {
    console.error('[Rentio] Excepción al cargar chats:', err);
    return [];
  }
}

export async function sendChatMessage(
  threadId: string,
  text: string,
  senderId: 'me' | 'them' = 'me'
): Promise<ChatMessage | null> {
  const timestamp = new Date().toLocaleTimeString('es-UY', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const newMessage: ChatMessage = {
    id: `msg-${Date.now()}`,
    senderId,
    text,
    timestamp,
  };

  const { error } = await supabase.from('chat_messages').insert({
    id: newMessage.id,
    thread_id: threadId,
    sender_id: senderId,
    text: newMessage.text,
    timestamp_label: newMessage.timestamp,
  });

  if (error) {
    console.error('[Rentio] Error al enviar mensaje en Supabase:', error.message);
    return null;
  }

  return newMessage;
}