import express from 'express';
import fs from 'fs';
import path from 'path';
import pool from './config/db';
import phoneRoutes from './routes/phoneRoutes';
import experianRoutes from './routes/experianRoutes';

function getNodeEnv(): string {
  if (process.env.NODE_ENV) {
    return process.env.NODE_ENV;
  }

  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    return 'development';
  }

  const envLine = fs
    .readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .find((line) => line.trim().startsWith('NODE_ENV='));

  return envLine ? envLine.split('=').slice(1).join('=').trim() : 'development';
}

function getEnvValue(key: string): string | undefined {
  if (process.env[key]) {
    return process.env[key];
  }

  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    return undefined;
  }

  const envLine = fs
    .readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .find((line) => line.trim().startsWith(`${key}=`));

  return envLine ? envLine.split('=').slice(1).join('=').trim() : undefined;
}

const app = express();

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());

if (getNodeEnv() !== 'production') {
  app.use((req, _res, next) => {
    const startedAt = Date.now();
    const body = Object.keys(req.body || {}).length ? req.body : undefined;

    _res.on('finish', () => {
      const durationMs = Date.now() - startedAt;
      console.log(
        `[dev-request] ${req.method} ${req.originalUrl} -> ${_res.statusCode} (${durationMs}ms)`,
        body ? body : ''
      );
    });

    next();
  });
}

app.use('/api', phoneRoutes);
app.use('/api', experianRoutes);

app.get('/', (req, res) => {
  res.send('API is running');
});

const PORT = process.env.PORT || 3000;

async function logStartupDiagnostics(): Promise<void> {
  const environment = getNodeEnv();
  console.log(`[startup] Environment: ${environment}`);
  console.log(
    `[startup] Database target: ${(getEnvValue('DB_HOST') || 'localhost')}:${getEnvValue('DB_PORT') || '5432'} / ${getEnvValue('DB_NAME') || 'mydatabase'}`
  );

  try {
    await pool.query('SELECT 1');
    console.log('[startup] Database connected successfully');
  } catch (err) {
    console.warn(
      '[startup] Database connection failed',
      err instanceof Error ? err.message : err
    );
  }

  console.log('[startup] Phone service ready');
  console.log('[startup] Experian service ready');
  console.log('[startup] Routes registered: POST /api/submit-phone, POST /api/experian');
}

async function startServer(): Promise<void> {
  await logStartupDiagnostics();
  app.listen(PORT, () => {
    console.log(`[startup] Server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
