export interface HeroSlide {
  id: string;
  categoryHandle: string;
  eyebrow: string;
  heading: string;
  description: string;
  ctaLabel: string;
  href: string;
  image: string;
  imageAlt: string;
  /** CSS object-position per viewport so each category product stays ideally framed */
  desktopObjectPosition: string;
  mobileObjectPosition: string;
  /** Optional mobile scale/shift class to keep product visually balanced on narrow screens */
  mobileImageClassName?: string;
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-watches',
    categoryHandle: 'watches',
    eyebrow: 'PREMIUM COLLECTION',
    heading: 'WATCHES',
    description: 'Timeless Styles for Every Occasion',
    ctaLabel: 'Shop Watches →',
    href: '/collections/watches',
    image: '/images/hero/hero-watches.webp',
    imageAlt:
      'Luxury stainless-steel and rose-gold chronograph wristwatch with black dial on dark studio backdrop',
    desktopObjectPosition: 'right center',
    mobileObjectPosition: '82% center',
  },
  {
    id: 'slide-sunglasses',
    categoryHandle: 'sunglasses',
    eyebrow: 'EVERYDAY LUXURY',
    heading: 'SUNGLASSES',
    description: 'Define Your Style. Own Every Moment.',
    ctaLabel: 'Shop Sunglasses →',
    href: '/collections/sunglasses',
    image: '/images/hero/hero-sunglasses.webp',
    imageAlt: 'Designer matte-black and brushed-gold polarized sunglasses on dark studio backdrop',
    desktopObjectPosition: 'right center',
    mobileObjectPosition: '76% center',
  },
  {
    id: 'slide-bags-purses',
    categoryHandle: 'bags-purses',
    eyebrow: 'SIGNATURE STYLE',
    heading: 'BAGS & PURSES',
    description: 'Elegance That Goes Everywhere.',
    ctaLabel: 'Explore Collection →',
    href: '/collections/bags-purses',
    image: '/images/hero/hero-purses.webp',
    imageAlt:
      'Structured black full-grain leather luxury handbag with brushed gold hardware on dark backdrop',
    desktopObjectPosition: 'right center',
    mobileObjectPosition: '76% center',
  },
  {
    id: 'slide-hoodies',
    categoryHandle: 'hoodies',
    eyebrow: 'URBAN ESSENTIALS',
    heading: 'HOODIES',
    description: 'Comfort Meets Contemporary Style.',
    ctaLabel: 'Shop Hoodies →',
    href: '/collections/hoodies',
    image: '/images/hero/hero-hoodies.webp',
    imageAlt:
      'Heavyweight matte-black luxury pullover hoodie with structured hood and warm rim lighting on dark backdrop',
    desktopObjectPosition: 'right center',
    mobileObjectPosition: '78% center',
  },
  {
    id: 'slide-belts',
    categoryHandle: 'belts',
    eyebrow: 'REFINED DETAILS',
    heading: 'BELTS',
    description: 'The Finishing Touch to Every Look.',
    ctaLabel: 'Shop Belts →',
    href: '/collections/belts',
    image: '/images/hero/hero-belts.webp',
    imageAlt:
      'Coiled full-grain black leather dress belt with brushed metallic buckle on dark slate studio backdrop',
    desktopObjectPosition: 'right center',
    mobileObjectPosition: '78% center',
  },
  {
    id: 'slide-bottles',
    categoryHandle: 'bottles',
    eyebrow: 'EVERYDAY ESSENTIALS',
    heading: 'BOTTLES',
    description: 'Stay Refined. Stay Refreshed.',
    ctaLabel: 'Shop Bottles →',
    href: '/collections/bottles',
    image: '/images/hero/hero-bottles.webp',
    imageAlt:
      'Sleek matte-black insulated stainless-steel luxury bottle with warm metallic accent on dark backdrop',
    desktopObjectPosition: 'right center',
    mobileObjectPosition: '80% center',
  },
];
