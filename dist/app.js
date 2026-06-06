"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const onboardingRoutes_1 = __importDefault(require("./routes/onboardingRoutes"));
const experianRoutes_1 = __importDefault(require("./routes/experianRoutes"));
const reportRoutes_1 = __importDefault(require("./routes/reportRoutes"));
const paymentRoutes_1 = __importDefault(require("./routes/paymentRoutes"));
function getNodeEnv() {
    if (process.env.NODE_ENV) {
        return process.env.NODE_ENV;
    }
    const envPath = path_1.default.resolve(process.cwd(), '.env');
    if (!fs_1.default.existsSync(envPath)) {
        return 'development';
    }
    const envLine = fs_1.default
        .readFileSync(envPath, 'utf8')
        .split(/\r?\n/)
        .find((line) => line.trim().startsWith('NODE_ENV='));
    return envLine ? envLine.split('=').slice(1).join('=').trim() : 'development';
}
function getEnvValue(key) {
    if (process.env[key]) {
        return process.env[key];
    }
    const envPath = path_1.default.resolve(process.cwd(), '.env');
    if (!fs_1.default.existsSync(envPath)) {
        return undefined;
    }
    const envLine = fs_1.default
        .readFileSync(envPath, 'utf8')
        .split(/\r?\n/)
        .find((line) => line.trim().startsWith(`${key}=`));
    return envLine ? envLine.split('=').slice(1).join('=').trim() : undefined;
}
const app = (0, express_1.default)();
// Parse JSON request bodies
app.use(express_1.default.json());
// Apply rate limiting middleware
app.use((0, express_rate_limit_1.default)({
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
            console.log(`[dev-request] ${req.method} ${req.originalUrl} -> ${_res.statusCode} (${durationMs}ms)`, body ? body : '');
        });
        next();
    });
}
app.use('/api', onboardingRoutes_1.default);
app.use('/api', experianRoutes_1.default);
app.use('/api', paymentRoutes_1.default);
app.use('/api/report', reportRoutes_1.default);
app.use((err, _req, res, _next) => {
    const message = err instanceof Error ? err.message : 'Internal server error';
    const statusCode = message === 'name, mobile and pan are required' || message === 'consent must be Y' ? 400 : 500;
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
