import { Pool } from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations(connectionString?: string) {
  const url = connectionString || process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is required to run migrations.');
  }

  const pool = new Pool({ connectionString: url });
  const client = await pool.connect();

  try {
    console.log('[Migrator] Connected to database. Ensuring migrations tracking table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS looktop_migrations (
        id SERIAL PRIMARY KEY,
        migration_name VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const migrationsDir = path.join(__dirname, 'migrations');
    if (!fs.existsSync(migrationsDir)) {
      console.log('[Migrator] No migrations directory found at', migrationsDir);
      return;
    }

    const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

    for (const file of files) {
      const checkRes = await client.query(
        'SELECT 1 FROM looktop_migrations WHERE migration_name = $1',
        [file]
      );
      if (checkRes.rowCount && checkRes.rowCount > 0) {
        console.log(`[Migrator] Migration ${file} is already applied.`);
        continue;
      }

      console.log(`[Migrator] Applying migration: ${file}...`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          'INSERT INTO looktop_migrations (migration_name) VALUES ($1)',
          [file]
        );
        await client.query('COMMIT');
        console.log(`[Migrator] Migration ${file} applied successfully.`);
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`[Migrator] Error applying migration ${file}:`, err);
        throw err;
      }
    }

    console.log('[Migrator] All pending migrations applied successfully.');
  } finally {
    client.release();
    await pool.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMigrations().catch((err) => {
    console.error('[Migrator] Fatal error:', err);
    process.exit(1);
  });
}
