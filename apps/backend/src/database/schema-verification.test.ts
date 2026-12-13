import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

test('Migration 001_looktop_core_schema.sql contains all required tables and constraints', () => {
  const possiblePaths = [
    path.join(__dirname, 'migrations', '001_looktop_core_schema.sql'),
    path.join(__dirname, '..', '..', 'src', 'database', 'migrations', '001_looktop_core_schema.sql'),
    path.resolve(process.cwd(), 'src', 'database', 'migrations', '001_looktop_core_schema.sql'),
    path.resolve(process.cwd(), 'apps', 'backend', 'src', 'database', 'migrations', '001_looktop_core_schema.sql'),
  ];

  const migrationPath = possiblePaths.find((p) => fs.existsSync(p));
  assert.ok(migrationPath, 'Migration file must exist');

  const sql = fs.readFileSync(migrationPath, 'utf-8');

  // Verify all 10 core tables exist in SQL
  const expectedTables = [
    'looktop_checkout_intent',
    'looktop_checkout_idempotency',
    'looktop_webhook_inbox',
    'looktop_outbox_event',
    'looktop_cod_verification',
    'looktop_cod_reconciliation',
    'looktop_consent_ledger',
    'looktop_risk_flag',
    'looktop_admin_audit_event',
    'looktop_product_attribute_value',
  ];

  for (const table of expectedTables) {
    assert.ok(
      sql.includes(`CREATE TABLE IF NOT EXISTS ${table}`),
      `Table ${table} must be defined in migration`
    );
  }

  // Verify Critical Constraints (Source: Document 05 Section 5 & 14)
  assert.ok(
    sql.includes('uq_idempotency_scope_key UNIQUE(scope, key_hash)'),
    'Idempotency table must enforce UNIQUE(scope, key_hash)'
  );
  assert.ok(
    sql.includes('uq_webhook_provider_event UNIQUE(provider, provider_event_id)'),
    'Webhook inbox must enforce UNIQUE(provider, provider_event_id)'
  );
  assert.ok(
    sql.includes('uq_product_attr UNIQUE(product_id, category_id, attribute_key)'),
    'Product attribute value must enforce UNIQUE(product_id, category_id, attribute_key)'
  );
});

test('Cryptographic SHA256 hashing behaves consistently for idempotency keys', () => {
  const payload1 = JSON.stringify({ cart_id: 'cart_123', amount: 1499 });
  const payload2 = JSON.stringify({ cart_id: 'cart_123', amount: 1499 });
  const payload3 = JSON.stringify({ cart_id: 'cart_123', amount: 1999 });

  const hash1 = crypto.createHash('sha256').update(payload1).digest('hex');
  const hash2 = crypto.createHash('sha256').update(payload2).digest('hex');
  const hash3 = crypto.createHash('sha256').update(payload3).digest('hex');

  assert.equal(hash1, hash2, 'Identical request payloads must produce identical hashes');
  assert.notEqual(hash1, hash3, 'Different request payloads must produce distinct hashes');
  assert.equal(hash1.length, 64, 'SHA-256 hex digest must be 64 characters');
});

test('Indian 6-digit postal code validation regex operates accurately', () => {
  const pinRegex = /^[1-9][0-9]{5}$/;

  assert.ok(pinRegex.test('400001'), 'Valid Mumbai PIN code should pass');
  assert.ok(pinRegex.test('110001'), 'Valid Delhi PIN code should pass');
  assert.ok(pinRegex.test('560001'), 'Valid Bengaluru PIN code should pass');

  assert.equal(pinRegex.test('012345'), false, 'PIN starting with 0 must fail');
  assert.equal(pinRegex.test('12345'), false, '5-digit PIN must fail');
  assert.equal(pinRegex.test('1234567'), false, '7-digit PIN must fail');
  assert.equal(pinRegex.test('40000A'), false, 'Alpha PIN must fail');
});

test('Migration 004_looktop_payments_and_cod.sql defines order, payment request, ledger, audit, and COD policy tables', () => {
  const possiblePaths = [
    path.join(__dirname, 'migrations', '004_looktop_payments_and_cod.sql'),
    path.join(__dirname, '..', '..', 'src', 'database', 'migrations', '004_looktop_payments_and_cod.sql'),
    path.resolve(process.cwd(), 'src', 'database', 'migrations', '004_looktop_payments_and_cod.sql'),
    path.resolve(process.cwd(), 'apps', 'backend', 'src', 'database', 'migrations', '004_looktop_payments_and_cod.sql'),
  ];
  const migrationPath = possiblePaths.find((p) => fs.existsSync(p));
  assert.ok(migrationPath, 'Migration 004 file must exist');

  const sql = fs.readFileSync(migrationPath, 'utf-8');
  for (const table of [
    'looktop_order',
    'looktop_payment_request',
    'looktop_payment_ledger',
    'looktop_payment_audit_event',
    'looktop_cod_policy_config',
  ]) {
    assert.ok(
      sql.includes(`CREATE TABLE IF NOT EXISTS ${table}`),
      `Table ${table} must be defined in migration 004`
    );
  }
  assert.ok(sql.includes('verified_utr VARCHAR(64) UNIQUE'));
  assert.ok(sql.includes('uq_payment_req_submitted_utr'));
});

test('Migration 005_looktop_admin_rbac_and_audit.sql defines staff, sessions, throttling, and immutable audit log tables', () => {
  const possiblePaths = [
    path.join(__dirname, 'migrations', '005_looktop_admin_rbac_and_audit.sql'),
    path.join(__dirname, '..', '..', 'src', 'database', 'migrations', '005_looktop_admin_rbac_and_audit.sql'),
    path.resolve(process.cwd(), 'src', 'database', 'migrations', '005_looktop_admin_rbac_and_audit.sql'),
    path.resolve(process.cwd(), 'apps', 'backend', 'src', 'database', 'migrations', '005_looktop_admin_rbac_and_audit.sql'),
  ];
  const migrationPath = possiblePaths.find((p) => fs.existsSync(p));
  assert.ok(migrationPath, 'Migration 005 file must exist');

  const sql = fs.readFileSync(migrationPath, 'utf-8');
  for (const table of [
    'looktop_staff_account',
    'looktop_admin_session',
    'looktop_admin_login_attempt',
    'looktop_admin_audit_log',
  ]) {
    assert.ok(
      sql.includes(`CREATE TABLE IF NOT EXISTS ${table}`),
      `Table ${table} must be defined in migration 005`
    );
  }
  for (const role of ['ADMIN', 'OPERATIONS', 'SUPPORT', 'INVENTORY_MANAGER', 'DELIVERY_MANAGER']) {
    assert.ok(sql.includes(`'${role}'`), `Role ${role} must be supported`);
  }
});

test('Migrations 006 and 007 define CMS product, inventory movement, store config, and analytics event tables', () => {
  const m006 = [
    path.join(__dirname, 'migrations', '006_looktop_catalog_and_cms.sql'),
    path.join(__dirname, '..', '..', 'src', 'database', 'migrations', '006_looktop_catalog_and_cms.sql'),
    path.resolve(process.cwd(), 'src', 'database', 'migrations', '006_looktop_catalog_and_cms.sql'),
    path.resolve(process.cwd(), 'apps', 'backend', 'src', 'database', 'migrations', '006_looktop_catalog_and_cms.sql'),
  ].find((p) => fs.existsSync(p));
  assert.ok(m006, 'Migration 006 file must exist');
  const sql6 = fs.readFileSync(m006, 'utf-8');
  for (const t of ['looktop_cms_product', 'looktop_inventory_movement', 'looktop_store_cms_config']) {
    assert.ok(sql6.includes(`CREATE TABLE IF NOT EXISTS ${t}`), `Table ${t} missing in 006`);
  }

  const m007 = [
    path.join(__dirname, 'migrations', '007_looktop_analytics_events.sql'),
    path.join(__dirname, '..', '..', 'src', 'database', 'migrations', '007_looktop_analytics_events.sql'),
    path.resolve(process.cwd(), 'src', 'database', 'migrations', '007_looktop_analytics_events.sql'),
    path.resolve(process.cwd(), 'apps', 'backend', 'src', 'database', 'migrations', '007_looktop_analytics_events.sql'),
  ].find((p) => fs.existsSync(p));
  assert.ok(m007, 'Migration 007 file must exist');
  const sql7 = fs.readFileSync(m007, 'utf-8');
  assert.ok(sql7.includes('CREATE TABLE IF NOT EXISTS looktop_analytics_event'));

  const m008 = [
    path.join(__dirname, 'migrations', '008_looktop_order_sync_and_outbox.sql'),
    path.join(__dirname, '..', '..', 'src', 'database', 'migrations', '008_looktop_order_sync_and_outbox.sql'),
    path.resolve(process.cwd(), 'src', 'database', 'migrations', '008_looktop_order_sync_and_outbox.sql'),
    path.resolve(process.cwd(), 'apps', 'backend', 'src', 'database', 'migrations', '008_looktop_order_sync_and_outbox.sql'),
  ].find((p) => fs.existsSync(p));
  assert.ok(m008, 'Migration 008 file must exist');
  const sql8 = fs.readFileSync(m008, 'utf-8');
  assert.ok(sql8.includes('CREATE TABLE IF NOT EXISTS looktop_payment_verification_idempotency'));
  assert.ok(sql8.includes('amount_paid_inr'));
  assert.ok(sql8.includes('inventory_committed_at'));
});
