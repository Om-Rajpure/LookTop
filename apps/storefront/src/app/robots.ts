import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_STORE_URL?.trim().replace(/\/+$/, '') || 'https://looktop.in';

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/collections/', '/products/', '/shipping-policy', '/returns'],
        disallow: ['/admin', '/admin/', '/api/', '/account', '/checkout', '/order-success', '/dashboard'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
