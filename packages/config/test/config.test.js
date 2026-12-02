import test from 'node:test';
import assert from 'node:assert/strict';
import { colors, typography, CATEGORIES, POLICIES } from '../dist/index.js';

test('Visual tokens match approved specifications', () => {
  assert.equal(colors.midnightBlack, '#171717');
  assert.equal(colors.warmIvory, '#F4F1EB');
  assert.equal(colors.mutedChampagne, '#C5A46D');
  assert.equal(colors.softStone, '#E7E3DC');
  assert.equal(colors.pureWhite, '#FFFFFF');
  assert.equal(colors.slateGrey, '#656565');
  assert.ok(typography.fonts.display.includes('Manrope'));
  assert.ok(typography.fonts.body.includes('Inter'));
});

test('Categories contain exactly the 6 approved categories in canonical order', () => {
  assert.equal(CATEGORIES.length, 6);
  const handles = CATEGORIES.map((c) => c.handle);
  assert.deepEqual(
    handles,
    ['watches', 'sunglasses', 'bags-purses', 'hoodies', 'belts', 'bottles']
  );
  const names = CATEGORIES.map((c) => c.name);
  assert.deepEqual(
    names,
    ['Watches', 'Sunglasses', 'Bags & Purses', 'Hoodies', 'Belts', 'Bottles']
  );
});

test('Commercial policies conform to approved baselines', () => {
  assert.equal(POLICIES.cashOnDelivery.convenienceFee, 49);
  assert.equal(POLICIES.shipping.freeShippingThreshold, 999);
  assert.equal(POLICIES.returns.windowDays, 7);
});

test('Unified Dashboard roles and navigation adhere to Document v1.2', async () => {
  const { ROLE_NAVIGATION, ROLE_DETAILS } = await import('../dist/index.js');
  const roles = Object.keys(ROLE_NAVIGATION);
  assert.deepEqual(roles.sort(), ['ADMIN', 'OPERATIONS', 'SUPPORT'].sort());

  // Support navigation must NOT have pricing, settings, or team administration
  const supportItems = ROLE_NAVIGATION.SUPPORT.flatMap((g) => g.items).map((i) => i.id);
  assert.ok(supportItems.includes('tickets'));
  assert.ok(supportItems.includes('order-lookup'));
  assert.ok(!supportItems.includes('team-access'));
  assert.ok(!supportItems.includes('pricing-discounts'));

  // Operations navigation must have picking, inventory, shipments, NDR/RTO
  const opsItems = ROLE_NAVIGATION.OPERATIONS.flatMap((g) => g.items).map((i) => i.id);
  assert.ok(opsItems.includes('pick-pack'));
  assert.ok(opsItems.includes('inventory-stock'));
  assert.ok(opsItems.includes('ndr-rto'));
  assert.ok(!opsItems.includes('team-access'));

  // Admin navigation must have full management capabilities
  const adminItems = ROLE_NAVIGATION.ADMIN.flatMap((g) => g.items).map((i) => i.id);
  assert.ok(adminItems.includes('team-access'));
  assert.ok(adminItems.includes('catalog-products'));
  assert.ok(adminItems.includes('media-library'));
  assert.ok(adminItems.includes('audit-security'));
});
