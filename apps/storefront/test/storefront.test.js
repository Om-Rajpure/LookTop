import test from 'node:test';
import assert from 'node:assert/strict';
import { colors, typography, CATEGORIES, POLICIES, ROLE_NAVIGATION, ROLE_DETAILS } from '@looktop/config';

test('Storefront Design Tokens match approved LookTop Editorial Palette', () => {
  assert.equal(colors.midnightBlack, '#171717');
  assert.equal(colors.warmIvory, '#F4F1EB');
  assert.equal(colors.mutedChampagne, '#C5A46D');
  assert.equal(colors.softStone, '#E7E3DC');
  assert.equal(colors.pureWhite, '#FFFFFF');
  assert.equal(colors.slateGrey, '#656565');
  assert.ok(typography.fonts.display.includes('Manrope'));
  assert.ok(typography.fonts.body.includes('Inter'));
});

test('Customer Storefront supports all six official categories with Indian GST HSN codes', () => {
  assert.equal(CATEGORIES.length, 6);
  assert.deepEqual(
    CATEGORIES.map((c) => c.name),
    ['Watches', 'Sunglasses', 'Bags & Purses', 'Hoodies', 'Belts', 'Bottles']
  );
  const hsnMap = Object.fromEntries(CATEGORIES.map((c) => [c.handle, c.hsnCode]));
  assert.equal(hsnMap['watches'], '9102');
  assert.equal(hsnMap['sunglasses'], '9004');
  assert.equal(hsnMap['bags-purses'], '4202');
  assert.equal(hsnMap['hoodies'], '6110');
  assert.equal(hsnMap['belts'], '4203');
  assert.equal(hsnMap['bottles'], '7323');
});

test('Free shipping threshold & COD fee calculations adhere to approved policy', () => {
  const calculateFees = (subtotal, isCod) => {
    const isFree = subtotal >= POLICIES.shipping.freeShippingThreshold || subtotal === 0;
    const shipping = isFree ? 0 : POLICIES.shipping.flatShippingFee;
    const cod = isCod && subtotal > 0 ? POLICIES.cashOnDelivery.convenienceFee : 0;
    return { shipping, cod, total: subtotal + shipping + cod };
  };

  // Under ₹999 prepaid: ₹79 shipping
  const cart1 = calculateFees(500, false);
  assert.equal(cart1.shipping, 79);
  assert.equal(cart1.cod, 0);
  assert.equal(cart1.total, 579);

  // Under ₹999 with COD: ₹79 shipping + ₹49 COD fee
  const cart2 = calculateFees(500, true);
  assert.equal(cart2.shipping, 79);
  assert.equal(cart2.cod, 49);
  assert.equal(cart2.total, 628);

  // Over ₹999 prepaid: Free shipping
  const cart3 = calculateFees(1500, false);
  assert.equal(cart3.shipping, 0);
  assert.equal(cart3.cod, 0);
  assert.equal(cart3.total, 1500);

  // Over ₹999 with COD: Free shipping + ₹49 COD fee
  const cart4 = calculateFees(1500, true);
  assert.equal(cart4.shipping, 0);
  assert.equal(cart4.cod, 49);
  assert.equal(cart4.total, 1549);
});

test('Unified Dashboard Document v1.2: Support navigation excludes Admin & Pricing', () => {
  const supportNav = ROLE_NAVIGATION.SUPPORT.flatMap((g) => g.items).map((i) => i.id);
  assert.ok(supportNav.includes('tickets'));
  assert.ok(supportNav.includes('order-lookup'));
  assert.ok(!supportNav.includes('team-access'));
  assert.ok(!supportNav.includes('pricing-discounts'));
  assert.ok(!supportNav.includes('settings-integrations'));
});

test('Unified Dashboard Document v1.2: Operations navigation contains Fulfilment & NDR', () => {
  const opsNav = ROLE_NAVIGATION.OPERATIONS.flatMap((g) => g.items).map((i) => i.id);
  assert.ok(opsNav.includes('order-processing'));
  assert.ok(opsNav.includes('pick-pack'));
  assert.ok(opsNav.includes('shipments'));
  assert.ok(opsNav.includes('ndr-rto'));
  assert.ok(opsNav.includes('inventory-stock'));
  assert.ok(!opsNav.includes('team-access'));
});

test('Unified Dashboard Document v1.2: Admin navigation has full Governance & Media Library', () => {
  const adminNav = ROLE_NAVIGATION.ADMIN.flatMap((g) => g.items).map((i) => i.id);
  assert.ok(adminNav.includes('team-access'));
  assert.ok(adminNav.includes('catalog-products'));
  assert.ok(adminNav.includes('media-library'));
  assert.ok(adminNav.includes('pricing-discounts'));
  assert.ok(adminNav.includes('settings-integrations'));
  assert.ok(adminNav.includes('audit-security'));
});
