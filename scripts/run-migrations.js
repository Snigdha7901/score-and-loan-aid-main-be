const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

let cachedEnv = null;

function loadEnvFile() {
  if (cachedEnv) {
    return cachedEnv;
  }

  const envPath = path.resolve(process.cwd(), '.env');
  const parsed = {};

  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');

    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) {
        continue;
      }

      const separatorIndex = line.indexOf('=');
      if (separatorIndex === -1) {
        continue;
      }

      const key = line.slice(0, separatorIndex).trim();
      const value = line.slice(separatorIndex + 1).trim();
      parsed[key] = value;
    }
  }

  cachedEnv = parsed;
  return parsed;
}

function getEnvValue(key) {
  return process.env[key] || loadEnvFile()[key];
}

function getRequiredEnvValue(key) {
  const value = getEnvValue(key);

  if (!value) {
    throw new Error(`Missing required database environment variable: ${key}`);
  }

  return value;
}

function getDatabaseConfig() {
  const connectionString = getEnvValue('DATABASE_URL');

  if (connectionString) {
    return { connectionString };
  }

  return {
    host: getRequiredEnvValue('DB_HOST'),
    user: getRequiredEnvValue('DB_USER'),
    password: String(getRequiredEnvValue('DB_PASSWORD')),
    database: getRequiredEnvValue('DB_NAME'),
    port: Number(getEnvValue('DB_PORT') || 5432)
  };
}

const expectedTables = [
  'users',
  'subscribers',
  'credit_reports',
  'loan_details',
  'credit_card_emi_details'
];

async function getMissingTables(pool) {
  const result = await pool.query(
    `
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = current_schema()
        AND table_name = ANY($1)
    `,
    [expectedTables]
  );

  const existingTables = new Set(result.rows.map((row) => row.table_name));
  return expectedTables.filter((table) => !existingTables.has(table));
}

async function runMigrations() {
  const migrationsDir = path.resolve(process.cwd(), 'migrations');
  const migrationFiles = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const pool = new Pool(getDatabaseConfig());

  try {
    const missingTables = await getMissingTables(pool);

    if (missingTables.length === 0) {
      console.log('[migrate] tables already exist, skipping');
      return;
    }

    console.log(`[migrate] missing tables: ${missingTables.join(', ')}`);

    for (const file of migrationFiles) {
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf8');

      console.log(`[migrate] running ${file}`);
      await pool.query(sql);
    }

    console.log('[migrate] complete');
  } finally {
    await pool.end();
  }
}

runMigrations().catch((error) => {
  console.error('[migrate] failed');
  console.error(error);
  process.exit(1);
});
