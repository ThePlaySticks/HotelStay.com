/**
 * HOTELSTAY — CENTRALIZED SOCIAL MEDIA CONFIGURATION
 * 
 * Official accounts:
 * - Instagram: hotelstaycom
 * - YouTube: hotelstaycom
 * - Facebook: HotelStay HotelStay
 * - TikTok: hotelstay.com
 * - Threads: hotelstaycom
 * - X: hotelstaycom
 */

export interface SocialAccount {
  id: string;
  name: string;
  handle: string;
  url: string;
  ariaLabel: string;
  isVerifiedUrl: boolean;
  notes?: string;
}

export const SOCIAL_ACCOUNTS: SocialAccount[] = [
  {
    id: 'instagram',
    name: 'Instagram',
    handle: 'hotelstaycom',
    url: process.env.NEXT_PUBLIC_INSTAGRAM_URL || 'https://instagram.com/hotelstaycom',
    ariaLabel: 'Follow HotelStay on Instagram (@hotelstaycom)',
    isVerifiedUrl: Boolean(process.env.NEXT_PUBLIC_INSTAGRAM_URL),
    notes: 'Official Instagram profile handle: hotelstaycom',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    handle: 'hotelstaycom',
    url: process.env.NEXT_PUBLIC_YOUTUBE_URL || 'https://youtube.com/@hotelstaycom',
    ariaLabel: 'Subscribe to HotelStay on YouTube (@hotelstaycom)',
    isVerifiedUrl: Boolean(process.env.NEXT_PUBLIC_YOUTUBE_URL),
    notes: 'Official YouTube channel handle: hotelstaycom',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    handle: 'HotelStay HotelStay',
    url: process.env.NEXT_PUBLIC_FACEBOOK_URL || 'https://facebook.com/hotelstaycom',
    ariaLabel: 'Connect with HotelStay on Facebook (HotelStay HotelStay)',
    isVerifiedUrl: Boolean(process.env.NEXT_PUBLIC_FACEBOOK_URL),
    notes: 'Official Facebook page display name: HotelStay HotelStay. Target URL can be overridden via NEXT_PUBLIC_FACEBOOK_URL.',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    handle: 'hotelstay.com',
    url: process.env.NEXT_PUBLIC_TIKTOK_URL || 'https://tiktok.com/@hotelstay.com',
    ariaLabel: 'Follow HotelStay on TikTok (@hotelstay.com)',
    isVerifiedUrl: Boolean(process.env.NEXT_PUBLIC_TIKTOK_URL),
    notes: 'Official TikTok handle: hotelstay.com',
  },
  {
    id: 'threads',
    name: 'Threads',
    handle: 'hotelstaycom',
    url: process.env.NEXT_PUBLIC_THREADS_URL || 'https://threads.net/@hotelstaycom',
    ariaLabel: 'Follow HotelStay on Threads (@hotelstaycom)',
    isVerifiedUrl: Boolean(process.env.NEXT_PUBLIC_THREADS_URL),
    notes: 'Official Threads handle: hotelstaycom',
  },
  {
    id: 'x',
    name: 'X',
    handle: 'hotelstaycom',
    url: process.env.NEXT_PUBLIC_X_URL || 'https://x.com/hotelstaycom',
    ariaLabel: 'Follow HotelStay on X (@hotelstaycom)',
    isVerifiedUrl: Boolean(process.env.NEXT_PUBLIC_X_URL),
    notes: 'Official X (formerly Twitter) handle: hotelstaycom',
  },
];
