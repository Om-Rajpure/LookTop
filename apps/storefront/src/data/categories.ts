import { CATEGORIES, type CategoryDefinition } from '@looktop/config';

export interface StorefrontCategory extends CategoryDefinition {
  href: string;
  shortcutImage: string;
  showcaseImage: string;
}

const CATEGORY_MEDIA_BY_HANDLE: Record<
  string,
  { shortcutImage: string; showcaseImage: string }
> = {
  watches: {
    shortcutImage: '/images/extracted/quick-watches.png',
    showcaseImage: '/images/hero/hero-watches.webp',
  },
  sunglasses: {
    shortcutImage: '/images/extracted/quick-sunglasses.png',
    showcaseImage: '/images/hero/hero-sunglasses.webp',
  },
  'bags-purses': {
    shortcutImage: '/images/extracted/quick-purses.png',
    showcaseImage: '/images/hero/hero-purses.webp',
  },
  hoodies: {
    shortcutImage: '/images/extracted/quick-hoodies.png',
    showcaseImage: '/images/hero/hero-hoodies.webp',
  },
  belts: {
    shortcutImage: '/images/extracted/quick-belts.png',
    showcaseImage: '/images/hero/hero-belts.webp',
  },
  bottles: {
    shortcutImage: '/images/extracted/quick-bottles.webp',
    showcaseImage: '/images/hero/hero-bottles.webp',
  },
};

/**
 * Centralized Storefront Category presentation list derived directly from
 * the single-source-of-truth CATEGORIES definition in @looktop/config.
 */
export const STOREFRONT_CATEGORIES: StorefrontCategory[] = [...CATEGORIES]
  .sort((a, b) => a.displayOrder - b.displayOrder)
  .map((cat) => {
    const media = CATEGORY_MEDIA_BY_HANDLE[cat.handle] ?? {
      shortcutImage: '/images/extracted/quick-watches.png',
      showcaseImage: '/images/hero/hero-watches.webp',
    };

    return {
      ...cat,
      href: `/collections/${cat.handle}`,
      shortcutImage: media.shortcutImage,
      showcaseImage: media.showcaseImage,
    };
  });
