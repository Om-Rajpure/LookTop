import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCanonicalIndianMobile,
  validatePasswordStrength,
  hashPasswordScrypt,
  verifyPasswordScrypt,
  getRuntimeSecret,
} from '../src/lib/security-utils.ts';

test('Canonical Indian mobile validation accepts valid 10-digit, 91, and +91 formats', () => {
  const cases = [
    ['9876543210', '9876543210'],
    ['+91 98765-43210', '9876543210'],
    ['919876543210', '9876543210'],
    ['+916000000001', '6000000001'],
    ['7387194235', '7387194235'],
  ];
  for (const [input, expected] of cases) {
    const res = parseCanonicalIndianMobile(input);
    assert.equal(res.ok, true, `Expected ${input} to be valid`);
    if (res.ok) {
      assert.equal(res.mobile10, expected);
      assert.equal(res.e164, `+91${expected}`);
    }
  }
});

test('Canonical Indian mobile validation rejects invalid prefixes, letters, wrong country codes, and incomplete numbers', () => {
  const invalid = [
    '',
    '1234567890', // starts with 1
    '5987654321', // starts with 5
    '+14155552671', // US code
    '+447911123456', // UK code
    '09876543210', // leading zero 11 digits
    '987654321', // 9 digits
    '987654321012345', // too long
    '98765abc10', // letters
    '91+9876543210', // malformed +
  ];
  for (const input of invalid) {
    const res = parseCanonicalIndianMobile(input);
    assert.equal(res.ok, false, `Expected ${input} to be rejected`);
  }
});

test('Customer password strength enforces complexity & common weak denylist and hashes via scrypt_n16384', () => {
  assert.ok(validatePasswordStrength('Short1A') !== null);
  assert.ok(validatePasswordStrength('Password123') !== null);
  assert.ok(validatePasswordStrength('LookTop123', ['looktop']) !== null);
  assert.ok(validatePasswordStrength('My9876543210Pass', ['9876543210']) !== null);
  assert.equal(validatePasswordStrength('VelvetHorizon#29'), null);

  const hash = hashPasswordScrypt('VelvetHorizon#29');
  assert.ok(hash.startsWith('scrypt_n16384:'));
  assert.equal(verifyPasswordScrypt('VelvetHorizon#29', hash), true);
  assert.equal(verifyPasswordScrypt('WrongPass#29', hash), false);
});

test('getRuntimeSecret fails closed in production when placeholder or missing secrets are supplied', () => {
  const mutableEnv = process.env as Record<string, string | undefined>;
  const prevNodeEnv = mutableEnv.NODE_ENV;
  const prevSecret = mutableEnv.CUSTOMER_SESSION_SECRET;
  try {
    mutableEnv.NODE_ENV = 'production';
    mutableEnv.CUSTOMER_SESSION_SECRET = 'looktop_dev_customer_session_secret_change_in_prod';
    assert.throws(() =>
      getRuntimeSecret(['CUSTOMER_SESSION_SECRET'], 'test_scope')
    );

    delete mutableEnv.CUSTOMER_SESSION_SECRET;
    assert.throws(() =>
      getRuntimeSecret(['CUSTOMER_SESSION_SECRET'], 'test_scope')
    );

    mutableEnv.CUSTOMER_SESSION_SECRET = 'a'.repeat(32);
    assert.equal(
      getRuntimeSecret(['CUSTOMER_SESSION_SECRET'], 'test_scope'),
      'a'.repeat(32)
    );
  } finally {
    if (prevNodeEnv === undefined) delete mutableEnv.NODE_ENV;
    else mutableEnv.NODE_ENV = prevNodeEnv;
    if (prevSecret === undefined) delete mutableEnv.CUSTOMER_SESSION_SECRET;
    else mutableEnv.CUSTOMER_SESSION_SECRET = prevSecret;
  }
});
