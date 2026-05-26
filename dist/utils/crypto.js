"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashOtp = hashOtp;
exports.timingSafeEqualHex = timingSafeEqualHex;
exports.generateOtp = generateOtp;
exports.generateSessionToken = generateSessionToken;
exports.hashSessionToken = hashSessionToken;
exports.encryptPan = encryptPan;
exports.decryptPan = decryptPan;
exports.maskPan = maskPan;
const crypto_1 = __importDefault(require("crypto"));
const OTP_SALT = process.env.OTP_SALT || 'local-dev-otp-salt';
const PAN_ENCRYPTION_KEY = process.env.PAN_ENCRYPTION_KEY || 'dev-only-pan-encryption-key-change-me-32';
const SESSION_TOKEN_BYTES = 32;
function normalizeKey(input) {
    return crypto_1.default.createHash('sha256').update(input).digest();
}
function hashOtp(mobileNumber, otp) {
    const hmac = crypto_1.default.createHmac('sha256', OTP_SALT);
    hmac.update(`${mobileNumber}:${otp}`);
    return hmac.digest('hex');
}
function timingSafeEqualHex(a, b) {
    const aBuf = Buffer.from(a, 'hex');
    const bBuf = Buffer.from(b, 'hex');
    if (aBuf.length !== bBuf.length) {
        return false;
    }
    return crypto_1.default.timingSafeEqual(aBuf, bBuf);
}
function generateOtp() {
    return String(crypto_1.default.randomInt(100000, 999999));
}
function generateSessionToken() {
    return crypto_1.default.randomBytes(SESSION_TOKEN_BYTES).toString('hex');
}
function hashSessionToken(token) {
    return crypto_1.default.createHash('sha256').update(token).digest('hex');
}
function encryptPan(pan) {
    const key = normalizeKey(PAN_ENCRYPTION_KEY);
    const iv = crypto_1.default.randomBytes(12);
    const cipher = crypto_1.default.createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(pan, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString('hex')}.${tag.toString('hex')}.${encrypted.toString('hex')}`;
}
function decryptPan(payload) {
    const [ivHex, tagHex, encryptedHex] = payload.split('.');
    if (!ivHex || !tagHex || !encryptedHex) {
        throw new Error('Invalid encrypted PAN payload');
    }
    const key = normalizeKey(PAN_ENCRYPTION_KEY);
    const decipher = crypto_1.default.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encryptedHex, 'hex')),
        decipher.final()
    ]);
    return decrypted.toString('utf8');
}
function maskPan(pan) {
    const cleaned = pan.toUpperCase().trim();
    if (cleaned.length <= 4) {
        return cleaned;
    }
    return `${cleaned.slice(0, 2)}******${cleaned.slice(-2)}`;
}
