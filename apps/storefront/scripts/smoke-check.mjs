import assert from 'node:assert/strict';

const BASE_URL = (process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');

async function runSmoke() {
  console.log(`[LookTop Smoke] Target: ${BASE_URL}`);

  // 1. Homepage & security headers
  const home = await fetch(`${BASE_URL}/`);
  assert.equal(home.status, 200, 'Homepage should return HTTP 200');
  assert.equal(home.headers.get('x-frame-options'), 'DENY');
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(home.headers.get('content-security-policy'), 'CSP header must be present');

  // 2. Robots, Sitemap, & Public Policy Pages
  const robots = await fetch(`${BASE_URL}/robots.txt`);
  assert.equal(robots.status, 200);
  const robotsText = await robots.text();
  assert.ok(robotsText.includes('Disallow: /admin'));

  const sitemap = await fetch(`${BASE_URL}/sitemap.xml`);
  assert.equal(sitemap.status, 200);
  const sitemapText = await sitemap.text();
  assert.ok(sitemapText.includes('/collections/watches'));

  for (const route of ['/shipping-policy', '/returns', '/faq', '/privacy-policy', '/terms']) {
    const r = await fetch(`${BASE_URL}${route}`);
    assert.equal(r.status, 200, `Expected ${route} to return HTTP 200`);
  }

  // 3. Health & Catalog API
  const health = await fetch(`${BASE_URL}/api/health`);
  assert.ok(health.status === 200 || health.status === 503);
  const healthJson = await health.json();
  assert.equal(healthJson.checks.catalogLoaded, true);

  const catalog = await fetch(`${BASE_URL}/api/store/catalog`);
  assert.equal(catalog.status, 200);
  const catalogJson = await catalog.json();
  assert.ok(Array.isArray(catalogJson.products) && catalogJson.products.length > 0);

  // 4. Product detail JSON-LD check
  const firstHandle = catalogJson.products[0].handle;
  const prodRes = await fetch(`${BASE_URL}/products/${firstHandle}`);
  assert.equal(prodRes.status, 200);
  const prodHtml = await prodRes.text();
  assert.ok(prodHtml.includes('"@type":"Product"') || prodHtml.includes('"@type": "Product"'));

  // 5. Security Access Control Checks (unauthenticated callers MUST be rejected)
  const adminUnauth = await fetch(`${BASE_URL}/api/admin/overview`);
  assert.equal(adminUnauth.status, 401, 'Admin overview must require authentication');

  const wishlistUnauth = await fetch(`${BASE_URL}/api/store/wishlist`);
  assert.equal(wishlistUnauth.status, 401, 'Customer wishlist API must require authentication');

  const submitUtrUnauth = await fetch(`${BASE_URL}/api/store/payments/00000000-0000-0000-0000-000000000000/submit-utr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE_URL },
    body: JSON.stringify({ utr: 'TEST1234567890' }),
  });
  assert.equal(submitUtrUnauth.status, 403, 'submit-utr without session/order authorization must return 403');

  // 6. Strict Indian mobile validation on auth OTP endpoint
  const badPhone = await fetch(`${BASE_URL}/api/store/auth/otp/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE_URL },
    body: JSON.stringify({ phone: '+14155552671', purpose: 'CUSTOMER_LOGIN' }),
  });
  assert.equal(badPhone.status, 400, 'Non-Indian phone number must be rejected');

  console.log('[LookTop Smoke] All production readiness smoke checks PASSED!');
}

runSmoke().catch((err) => {
  console.error('[LookTop Smoke] FAILED:', err);
  process.exit(1);
});
