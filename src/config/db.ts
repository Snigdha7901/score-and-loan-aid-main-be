// local db
import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';

let cachedEnv: Record<string, string> | null = null;

function loadEnvFile(): Record<string, string> {
  if (cachedEnv) {
    return cachedEnv;
  }

  const envPath = path.resolve(process.cwd(), '.env');
  const parsed: Record<string, string> = {};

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

function getEnvValue(key: string): string | undefined {
  return process.env[key] || loadEnvFile()[key];
}
// const pool = new Pool({
//   connectionString: getEnvValue('DATABASE_URL')
// }); //  GCP DB USe
function getRequiredEnvValue(key: string): string {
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

const pool = new Pool(getDatabaseConfig());

export default pool;
