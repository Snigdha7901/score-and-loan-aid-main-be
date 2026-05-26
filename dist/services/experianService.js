"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildExperianRequestPayload = buildExperianRequestPayload;
exports.getExperianResponse = getExperianResponse;
const axios_1 = __importDefault(require("axios"));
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
function resolveSurepassConfig() {
    const environment = getEnvValue('NODE_ENV');
    if (environment === 'production') {
        const endpoint = getEnvValue('SUREPASS_EXPERIAN_PROD_ENDPOINT');
        const token = getEnvValue('SUREPASS_EXPERIAN_PROD_TOKEN');
        if (!endpoint || !token) {
            throw new Error('SUREPASS_EXPERIAN_PROD_ENDPOINT and SUREPASS_EXPERIAN_PROD_TOKEN must be configured');
        }
        return {
            endpoint,
            token
        };
    }
    const endpoint = getEnvValue('SUREPASS_EXPERIAN_SANDBOX_ENDPOINT');
    const token = getEnvValue('SUREPASS_EXPERIAN_SANDBOX_TOKEN');
    if (!endpoint || !token) {
        throw new Error('SUREPASS_EXPERIAN_SANDBOX_ENDPOINT and SUREPASS_EXPERIAN_SANDBOX_TOKEN must be configured');
    }
    return {
        endpoint,
        token
    };
}
function buildExperianRequestPayload(payload) {
    return {
        name: String(payload.name || '').trim(),
        consent: String(payload.consent || 'Y').trim().toUpperCase() === 'Y' ? 'Y' : 'N',
        mobile: String(payload.mobile || '').trim(),
        pan: String(payload.pan || '').trim().toUpperCase()
    };
}
async function getExperianResponse(payload) {
    const { endpoint, token } = resolveSurepassConfig();
    try {
        const { data } = await axios_1.default.post(endpoint, payload, {
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            timeout: 20000
        });
        return data;
    }
    catch (err) {
        const axiosError = err;
        if (axiosError?.response || axiosError?.request) {
            const status = axiosError.response?.status;
            const details = axiosError.response?.data
                ? JSON.stringify(axiosError.response.data)
                : axiosError.message;
            throw new Error(`Surepass request failed${status ? ` (${status})` : ''}: ${details}`);
        }
        throw new Error(`Surepass request failed: ${err instanceof Error ? err.message : String(err)}`);
    }
}
