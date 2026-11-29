/**
 * LookTop Visual Design System Tokens
 * Source: LookTop Document 03 — Visual Design System v1.0
 */

export const colors = {
  // Brand Primary & Background Surfaces
  midnightBlack: '#171717',
  warmIvory: '#F4F1EB',
  mutedChampagne: '#C5A46D',
  softStone: '#E7E3DC',
  pureWhite: '#FFFFFF',
  slateGrey: '#656565',

  // Semantic UI Mapping
  surface: {
    base: '#F4F1EB', // Warm Ivory page background
    card: '#FFFFFF', // Pure White product card
    subtle: '#E7E3DC', // Soft Stone secondary container
    inverted: '#171717', // Midnight Black header/footer
  },
  text: {
    primary: '#171717', // Midnight Black
    secondary: '#656565', // Slate Grey
    accent: '#C5A46D', // Muted Champagne
    inverted: '#FFFFFF', // Pure White
  },
  border: {
    subtle: '#E7E3DC',
    medium: '#C5A46D',
    strong: '#171717',
  },
  status: {
    success: '#2E7D32',
    warning: '#ED6C02',
    error: '#D32F2F',
    info: '#0288D1',
  },
} as const;

export const typography = {
  fonts: {
    display: 'Manrope, sans-serif',
    body: 'Inter, sans-serif',
    prices: 'Inter, sans-serif',
  },
  weights: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
} as const;

export const mediaAspectRatio = {
  productCard: '3/4', // 3:4 portrait aspect ratio
  productGallery: '4/5', // 4:5 detailed gallery aspect ratio
  banner: '16/9',
  bannerMobile: '4/3',
} as const;

export const touchTargets = {
  minSize: '44px',
} as const;
