import { defineConfig, loadEnv } from '@medusajs/framework/utils';

loadEnv(process.env.NODE_ENV || 'development', process.cwd());

export default defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl: process.env.REDIS_URL,
    http: {
      storeCors: process.env.STOREFRONT_CORS || 'http://localhost:3000',
      adminCors: process.env.ADMIN_CORS || 'http://localhost:7001,http://localhost:9000',
      authCors: process.env.AUTH_CORS || 'http://localhost:3000,http://localhost:7001,http://localhost:9000',
      jwtSecret: process.env.JWT_SECRET || 'supersecret_looktop_jwt_token_change_in_production_1234567890',
      cookieSecret: process.env.COOKIE_SECRET || 'supersecret_looktop_cookie_secret_change_in_production_1234567890',
    },
  },
  admin: {
    disable: false,
  },
  modules: [
    {
      resolve: './dist/modules/looktop',
    },
  ],
});
