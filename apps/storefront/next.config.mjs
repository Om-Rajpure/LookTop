/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';
const mediaCdnHost = process.env.NEXT_PUBLIC_MEDIA_CDN_HOST?.trim();

const cspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://looktop.in https://*.looktop.in https://images.unsplash.com https://www.google-analytics.com https://www.googletagmanager.com" +
    (mediaCdnHost ? ` https://${mediaCdnHost}` : ''),
  "connect-src 'self' https://looktop.in https://*.looktop.in https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const nextConfig = {
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'looktop.in' },
      { protocol: 'https', hostname: '*.looktop.in' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      ...(mediaCdnHost ? [{ protocol: 'https', hostname: mediaCdnHost }] : []),
    ],
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  async headers() {
    const baseHeaders = [
      { key: 'Content-Security-Policy', value: cspDirectives },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ];
    if (isProd) {
      baseHeaders.push({
        key: 'Strict-Transport-Security',
        value: 'max-age=31536000; includeSubDomains',
      });
    }
    return [
      {
        source: '/:path*',
        headers: baseHeaders,
      },
    ];
  },
};

export default nextConfig;
