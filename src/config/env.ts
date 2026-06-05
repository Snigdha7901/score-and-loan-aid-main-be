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

export function getEnvValue(key: string): string | undefined {
  return process.env[key] || loadEnvFile()[key];
}

export function isProduction(): boolean {
  return getEnvValue('NODE_ENV') === 'production';
}
