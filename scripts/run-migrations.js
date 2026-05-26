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

async function runMigrations() {
  const migrationsDir = path.resolve(process.cwd(), 'migrations');
  const migrationFiles = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const pool = new Pool(getDatabaseConfig());

  try {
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
