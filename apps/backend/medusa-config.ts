import { defineConfig, loadEnv } from '@medusajs/framework/utils';

loadEnv(process.env.NODE_ENV || 'development', process.cwd());

const isProd = process.env.NODE_ENV === 'production';

function resolveProdSecret(name: string, devFallback: string): string {
  const val = process.env[name]?.trim();
  const isPlaceholder =
    !val ||
    val.length < 24 ||
    val.includes('change_in_production') ||
    val.includes('supersecret_looktop');

  if (isProd && isPlaceholder) {
    throw new Error(
      `Security configuration error: ${name} must be a strong non-placeholder secret (>=24 chars) in production.`
    );
  }
  return val || devFallback;
}

export default defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl: process.env.REDIS_URL,
    http: {
      storeCors:
        process.env.STOREFRONT_CORS ||
        (isProd ? 'https://looktop.in' : 'http://localhost:3000'),
      adminCors:
        process.env.ADMIN_CORS ||
        (isProd ? 'https://admin.looktop.in' : 'http://localhost:7001,http://localhost:9000'),
      authCors:
        process.env.AUTH_CORS ||
        (isProd ? 'https://looktop.in,https://admin.looktop.in' : 'http://localhost:3000,http://localhost:7001,http://localhost:9000'),
      jwtSecret: resolveProdSecret('JWT_SECRET', 'dev_only_jwt_secret_not_for_production_usage'),
      cookieSecret: resolveProdSecret('COOKIE_SECRET', 'dev_only_cookie_secret_not_for_production_usage'),
    },
  },
  admin: {
    disable: true,
  },
  modules: [
    {
      resolve: './src/modules/looktop',
    },
  ],
});
