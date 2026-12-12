import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';

function hashScrypt(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const password = await rl.question('Enter new LookTop Admin password (min 10 chars, upper+lower+number): ');
  rl.close();

  if (password.length < 10 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    console.error('Password does not meet complexity policy.');
    process.exit(1);
  }

  const hash = hashScrypt(password);
  const envPath = path.resolve(process.cwd(), '.env.local');
  let contents = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  const line = `LOOKTOP_ADMIN_PASSWORD_HASH="${hash}"`;

  if (/^LOOKTOP_ADMIN_PASSWORD_HASH=.*/m.test(contents)) {
    contents = contents.replace(/^LOOKTOP_ADMIN_PASSWORD_HASH=.*/m, line);
  } else {
    contents = contents.trimEnd() + '\n' + line + '\n';
  }
  fs.writeFileSync(envPath, contents, 'utf8');
  console.log('Updated LOOKTOP_ADMIN_PASSWORD_HASH in apps/storefront/.env.local cleanly.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
