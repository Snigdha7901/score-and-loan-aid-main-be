"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRedisClient = getRedisClient;
const redis_1 = require("redis");
const env_1 = require("./env");
const redisClient = (0, redis_1.createClient)({
    url: (0, env_1.getEnvValue)('REDIS_URL') || 'redis://localhost:6379'
});
let connectionPromise = null;
redisClient.on('error', (err) => {
    console.error('[redis]', err);
});
async function getRedisClient() {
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
