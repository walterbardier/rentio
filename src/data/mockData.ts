// src/data/mockData.ts
import type { GuaranteeType, UserProfile } from '../types/rentio';

export const MONTEVIDEO_NEIGHBORHOODS = [
  'Aguada',
  'Reducto',
  'Pocitos',
  'Cordón',
  'Parque Rodó',
  'Punta Carretas',
  'Centro',
  'Malvín',
  'Buceo',
  'Tres Cruces',
  'Palermo',
  'Ciudad Vieja',
  'Malvín Norte',
  'Cerro',
  'Cerrito',
];

export const URUGUAY_GUARANTEES: GuaranteeType[] = [
  'ANDA',
  'CGN',
  'Porto Seguro',
  'SURA',
  'Depósito',
];

export const COMMON_AMENITIES = [
  'Balcón',
  'Cochera',
  'Ascensor',
  'Portería / Seguridad',
  'Parrillero',
  'Aire acondicionado',
  'Pet friendly',
];

export const INITIAL_USER: UserProfile = {
  id: '',
  name: '',
  email: '',
  avatar: '',
  bio: '',
  neighborhood: 'Cordón',
  phone: '',
  isSellerMode: false,
  rating: 5.0,
  reviewsCount: 0,
  reviews: [],
};