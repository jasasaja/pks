import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) {
  try {
    const env = readFileSync('.env.local', 'utf8');
    const match = env.match(/^DATABASE_URL=["']?([^"'\r\n]+)["']?/m);
    if (match?.[1]) process.env.DATABASE_URL = match[1];
  } catch {
  }
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('ERROR: DATABASE_URL tidak ditemukan di environment atau .env.local');
  process.exit(1);
}

const sql = neon(databaseUrl);
const migrationDir = join(process.cwd(), 'src', 'db', 'migrations');
const force = process.argv.includes('--force') || process.env.MIGRATE_FORCE === '1';

async function main() {
  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const files = readdirSync(migrationDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const applied = await sql`
      SELECT filename FROM schema_migrations WHERE filename = ${file}
    `;
    if (applied.length > 0 && !force) {
      console.log(`skip  ${file} (sudah diterapkan)`);
      continue;
    }

    const content = readFileSync(join(migrationDir, file), 'utf8');
    const statements = content
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n')
      .split(';')
      .map((statement) => statement.trim())
      .filter(Boolean);

    for (const statement of statements) {
      await sql.query(statement);
    }

    await sql`
      INSERT INTO schema_migrations (filename) VALUES (${file})
      ON CONFLICT (filename) DO UPDATE SET applied_at = CURRENT_TIMESTAMP
    `;
    console.log(`apply ${file}`);
  }
}

main().catch((error) => {
  console.error('Migrasi gagal:', error);
  process.exit(1);
});
