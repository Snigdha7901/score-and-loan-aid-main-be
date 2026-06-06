import express from 'express';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import pool from './config/db';
import onboardingRoutes from './routes/onboardingRoutes';
import experianRoutes from './routes/experianRoutes';
import reportRoutes from './routes/reportRoutes';
import paymentRoutes from './routes/paymentRoutes';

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

// Parse JSON request bodies
app.use(express.json());

// Apply rate limiting middleware
app.use(rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
}));
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});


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
app.use('/api', onboardingRoutes);
app.use('/api', experianRoutes);
app.use('/api', paymentRoutes);
app.use('/api/report', reportRoutes);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = err instanceof Error ? err.message : 'Internal server error';
  const statusCode =
    message === 'name, mobile and pan are required' || message === 'consent must be Y' ? 400 : 500;

  res.status(statusCode).json({
    error: message
  });
});

app.get('/', (req, res) => {
  res.send('API is running');
});


const PORT = process.env.PORT || 3000;

console.log("Starting app...");
console.log("PORT:", PORT);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
