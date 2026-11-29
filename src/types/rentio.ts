// src/types/rentio.ts
export type NavTab = 'home' | 'search' | 'map' | 'messages' | 'profile';
export type OperationType = 'alquiler' | 'venta';
export type CurrencyType = 'UYU' | 'USD';
export type GuaranteeType = 'ANDA' | 'CGN' | 'Porto Seguro' | 'SURA' | 'Depósito';

export interface SellerReview {
  id: string;
  author: string;
  rating: number; // 1 a 5
  comment: string;
  date: string;
  tag: string;
}

export interface NeighborhoodSignal {
  id: string;
  author: string;
  role: string;
  note: string;
  createdAt: string;
}

export interface Apartment {
  id: string;
  title: string;
  neighborhood: string;
  address: string;
  operation: OperationType;
  price: number;
  currency: CurrencyType;
  commonExpensesUYU: number;
  bedrooms: number;
  bathrooms: number;
  areaM2: number;
  floor: number;
  isNew?: boolean;
  isDeal?: boolean;
  guarantees: GuaranteeType[];
  amenities: string[];
  description: string;
  images: string[];
  /** Coordenadas relativas (0-100) para el mapa interactivo de Montevideo */
  mapCoords: { x: number; y: number };
  seller: {
    id: string;
    name: string;
    avatar: string;
    phone?: string; // Formato internacional sin '+' para wa.me, ej: 59899123456
    verified: boolean;
    rating: number;
    reviewsCount: number;
    reviews: SellerReview[];
  };
  communityNotes: NeighborhoodSignal[];
}

export interface ChatMessage {
  id: string;
  senderId: 'me' | 'them';
  text: string;
  timestamp: string;
}

export interface ChatThread {
  id: string;
  apartmentId: string;
  apartmentTitle: string;
  partnerName: string;
  partnerAvatar: string;
  partnerPhone?: string;
  unreadCount: number;
  messages: ChatMessage[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  bio: string;
  neighborhood: string;
  phone?: string;
  isSellerMode: boolean;
  rating: number;
  reviewsCount: number;
  reviews: SellerReview[];
}

export interface SearchFilters {
  query: string;
  operation: 'all' | OperationType;
  neighborhood: string;
  minBedrooms: number;
  maxPrice: number | null;
  currency: CurrencyType;
  guarantees: GuaranteeType[];
  amenities: string[];
}