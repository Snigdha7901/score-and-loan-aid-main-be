import { createClient } from 'redis';
import { getEnvValue } from './env';

const redisClient = createClient({
  url: getEnvValue('REDIS_URL') || 'redis://localhost:6379'
});

let connectionPromise: Promise<typeof redisClient> | null = null;

redisClient.on('error', (err) => {
  console.error('[redis]', err);
});

export async function getRedisClient(): Promise<typeof redisClient> {
  if (redisClient.isOpen) {
    return redisClient;
  }

  if (!connectionPromise) {
    connectionPromise = redisClient.connect().catch((err) => {
      connectionPromise = null;
      throw err;
    });
  }

  return connectionPromise;
}
