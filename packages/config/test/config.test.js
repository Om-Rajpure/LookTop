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

test('Categories contain exactly the 6 approved categories', () => {
  assert.equal(CATEGORIES.length, 6);
  const handles = CATEGORIES.map((c) => c.handle);
  assert.deepEqual(
    handles.sort(),
    ['belts', 'hoodies', 'purses', 'sports-shoes', 'sunglasses', 'watches'].sort()
  );
});

test('Commercial policies conform to approved baselines', () => {
  assert.equal(POLICIES.cashOnDelivery.convenienceFee, 49);
  assert.equal(POLICIES.shipping.freeShippingThreshold, 999);
  assert.equal(POLICIES.returns.windowDays, 7);
});
