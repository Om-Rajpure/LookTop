import type { MetadataRoute } from 'next';
import { CATEGORIES } from '@looktop/config';
import { getAllCatalogProductsSync } from '@/lib/catalog-store';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl =
    process.env.NEXT_PUBLIC_STORE_URL?.trim().replace(/\/+$/, '') || 'https://looktop.in';

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/collections`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/shipping-policy`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${baseUrl}/returns`, changeFrequency: 'monthly', priority: 0.4 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = CATEGORIES.map((c) => ({
    url: `${baseUrl}/collections/${c.handle}`,
    changeFrequency: 'daily',
    priority: 0.85,
  }));

  const products = getAllCatalogProductsSync({ includeUnpublished: false });
  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${baseUrl}/products/${p.handle}`,
    lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
