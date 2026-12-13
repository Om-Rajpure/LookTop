import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { CATEGORIES, POLICIES } from '@looktop/config';
import { HERO_SLIDES, type HeroSlide } from '@/data/heroSlides';
import { recordAdminAuditEvent } from '@/lib/admin-auth';
import { resolveConfiguredDataPath } from '@/lib/security-utils';

export interface PromoBannerConfig {
  enabled: boolean;
  eyebrow: string;
  headlinePrefix: string;
  headlineHighlight: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  imageAlt: string;
}

export interface TrendingCollectionConfig {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  image: string;
  imageAlt: string;
  objectPosition: string;
}

export interface StoreCmsConfig {
  heroSlides: HeroSlide[];
  heroAutoScrollMs: number;
  promoBanner: PromoBannerConfig;
  trendingCollections: TrendingCollectionConfig[];
  bestSellerProductIds: string[];
  newArrivalProductIds: string[];
  sectionVisibility: {
    heroCarousel: boolean;
    categoryShortcuts: boolean;
    shopByCategory: boolean;
    bestSellers: boolean;
    promoBanner: boolean;
    trendingCollections: boolean;
    newArrivals: boolean;
    trustPillars: boolean;
  };
  navigationCategoryHandles: string[];
  shippingSettings: {
    freeShippingThresholdInr: number;
    flatShippingFeeInr: number;
    expressShippingFeeInr: number;
    standardEstimate: string;
    expressEstimate: string;
    announcementText: string;
  };
  returnPolicySettings: {
    windowDays: number;
    headline: string;
    details: string;
  };
  contactSettings: {
    supportEmail: string;
    whatsappNumber: string;
    operationalHours: string;
    grievanceOfficerName: string;
    grievanceEmail: string;
    registeredEntity: string;
  };
  updatedByStaffId: string | null;
  updatedAt: string;
}

const CMS_STORE_FILE = path.join(os.tmpdir(), 'looktop-cms-store.json');

export function createDefaultStoreCmsConfig(): StoreCmsConfig {
  return {
    heroSlides: HERO_SLIDES,
    heroAutoScrollMs: 3000,
    promoBanner: {
      enabled: true,
      eyebrow: 'EXCLUSIVE OFFERS',
      headlinePrefix: 'UP TO ',
      headlineHighlight: '40% OFF',
      description: 'Premium Watches & Accessories',
      ctaLabel: 'Shop Now →',
      ctaHref: '/collections/watches',
      image: '/images/banners/exclusive-offer-watch.webp',
      imageAlt: 'Silver and rose-gold chronograph wristwatch on dark volcanic slate',
    },
    trendingCollections: [
      {
        id: 'everyday-essentials',
        eyebrow: 'CURATED FOR YOU',
        title: 'Everyday Essentials',
        description: 'Timeless pieces for your everyday style.',
        ctaLabel: 'Explore Collection →',
        href: '/collections/watches',
        image: '/images/collections/trending-essentials.webp',
        imageAlt:
          'Brushed stainless-steel chronograph wristwatch with black dial and gold accents on dark obsidian stone',
        objectPosition: 'right center',
      },
      {
        id: 'premium-picks',
        eyebrow: "EDITOR'S SELECTION",
        title: 'Premium Picks',
        description: 'Standout accessories worth discovering.',
        ctaLabel: 'Discover More →',
        href: '/collections/sunglasses',
        image: '/images/collections/trending-premium.webp',
        imageAlt:
          'Sleek matte-black luxury sunglasses with brushed metallic bridge and warm amber studio highlights',
        objectPosition: 'right center',
      },
      {
        id: 'gift-collection',
        eyebrow: 'THOUGHTFUL GIFTING',
        title: 'Gift Collection',
        description: 'Make every occasion feel special.',
        ctaLabel: 'Explore Gifts →',
        href: '/collections',
        image: '/images/collections/trending-gift.webp',
        imageAlt:
          'Matte-black rigid luxury gift box wrapped with a rich orange satin ribbon on dark stone surface',
        objectPosition: 'right center',
      },
    ],
    bestSellerProductIds: ['prod_watch_01', 'prod_watch_02', 'prod_watch_03'],
    newArrivalProductIds: [
      'prod_sunglasses_01',
      'prod_belt_01',
      'prod_hoodie_01',
      'prod_purse_01',
    ],
    sectionVisibility: {
      heroCarousel: true,
      categoryShortcuts: true,
      shopByCategory: true,
      bestSellers: true,
      promoBanner: true,
      trendingCollections: true,
      newArrivals: true,
      trustPillars: true,
    },
    navigationCategoryHandles: CATEGORIES.map((c) => c.handle),
    shippingSettings: {
      freeShippingThresholdInr: POLICIES.shipping.freeShippingThreshold,
      flatShippingFeeInr: POLICIES.shipping.flatShippingFee,
      expressShippingFeeInr: 99,
      standardEstimate: '3–5 business days across India',
      expressEstimate: '1–2 business days (Metro cities)',
      announcementText: 'Complimentary Express Shipping on Orders Above ₹999',
    },
    returnPolicySettings: {
      windowDays: POLICIES.returns.windowDays,
      headline: '7-Day Hassle-Free Returns & Exchanges',
      details:
        'Unused items in original packaging with tags/box qualify for free reverse pickup within 7 days of delivery.',
    },
    contactSettings: {
      supportEmail: 'support@looktop.in',
      whatsappNumber: process.env.LOOKTOP_UPI_CONTACT_NUMBER?.trim() || '7387194235',
      operationalHours: 'Mon–Sat, 10:00 AM – 7:00 PM IST',
      grievanceOfficerName: 'Mr. Rohan Mehta',
      grievanceEmail: 'grievance@looktop.in',
      registeredEntity: 'LookTop Retail Private Limited (OS7)',
    },
    updatedByStaffId: null,
    updatedAt: '2026-12-01T09:00:00.000Z',
  };
}

export function getStoreCmsConfigSync(): StoreCmsConfig {
  try {
    const cmsFile = resolveConfiguredDataPath('looktop-cms-store.json', CMS_STORE_FILE);
    const raw = fs.readFileSync(cmsFile, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreCmsConfig>;
    const defaults = createDefaultStoreCmsConfig();
    return {
      ...defaults,
      ...parsed,
      promoBanner: { ...defaults.promoBanner, ...(parsed.promoBanner || {}) },
      sectionVisibility: {
        ...defaults.sectionVisibility,
        ...(parsed.sectionVisibility || {}),
      },
      shippingSettings: {
        ...defaults.shippingSettings,
        ...(parsed.shippingSettings || {}),
      },
      returnPolicySettings: {
        ...defaults.returnPolicySettings,
        ...(parsed.returnPolicySettings || {}),
      },
      contactSettings: {
        ...defaults.contactSettings,
        ...(parsed.contactSettings || {}),
      },
      navigationCategoryHandles: CATEGORIES.map((c) => c.handle),
    };
  } catch {
    return createDefaultStoreCmsConfig();
  }
}

let cmsQueue: Promise<unknown> = Promise.resolve();

export async function updateStoreCmsConfig(
  patch: Partial<StoreCmsConfig>,
  actor: { staffId: string; email: string; activeRole: string; ipAddress: string }
): Promise<StoreCmsConfig> {
  const next = cmsQueue.then(async () => {
    const current = getStoreCmsConfigSync();
    const updated: StoreCmsConfig = {
      ...current,
      ...patch,
      heroSlides: Array.isArray(patch.heroSlides) && patch.heroSlides.length > 0
        ? patch.heroSlides
        : current.heroSlides,
      heroAutoScrollMs:
        typeof patch.heroAutoScrollMs === 'number' && patch.heroAutoScrollMs >= 1500
          ? Math.min(15000, Math.round(patch.heroAutoScrollMs))
          : current.heroAutoScrollMs,
      promoBanner: { ...current.promoBanner, ...(patch.promoBanner || {}) },
      trendingCollections: Array.isArray(patch.trendingCollections) && patch.trendingCollections.length > 0
        ? patch.trendingCollections
        : current.trendingCollections,
      sectionVisibility: {
        ...current.sectionVisibility,
        ...(patch.sectionVisibility || {}),
      },
      shippingSettings: {
        ...current.shippingSettings,
        ...(patch.shippingSettings || {}),
      },
      returnPolicySettings: {
        ...current.returnPolicySettings,
        ...(patch.returnPolicySettings || {}),
      },
      contactSettings: {
        ...current.contactSettings,
        ...(patch.contactSettings || {}),
      },
      navigationCategoryHandles: CATEGORIES.map((c) => c.handle),
      updatedByStaffId: actor.staffId,
      updatedAt: new Date().toISOString(),
    };

    const cmsFile = resolveConfiguredDataPath('looktop-cms-store.json', CMS_STORE_FILE);
    const tmp = `${cmsFile}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify(updated, null, 2), 'utf8');
    await fsp.rename(tmp, cmsFile);

    await recordAdminAuditEvent({
      actorStaffId: actor.staffId,
      actorEmail: actor.email,
      actorRole: actor.activeRole,
      action: 'STORE_CMS_UPDATED',
      targetType: 'STORE_CMS',
      targetId: 'default',
      previousValue: null,
      updatedValue: { keys: Object.keys(patch) },
      ipAddress: actor.ipAddress,
    });

    return updated;
  });

  cmsQueue = next.catch(() => undefined);
  return next;
}
