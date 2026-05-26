"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// local db
const pg_1 = require("pg");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
let cachedEnv = null;
function loadEnvFile() {
    if (cachedEnv) {
        return cachedEnv;
    }
    const envPath = path_1.default.resolve(process.cwd(), '.env');
    const parsed = {};
    if (fs_1.default.existsSync(envPath)) {
        const content = fs_1.default.readFileSync(envPath, 'utf8');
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
// const pool = new Pool({
//   connectionString: getEnvValue('DATABASE_URL')
// }); //  GCP DB USe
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
const pool = new pg_1.Pool(getDatabaseConfig());
exports.default = pool;
