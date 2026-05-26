"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validatePhoneNumber = validatePhoneNumber;
exports.validatePanNumber = validatePanNumber;
exports.validateDateOfBirth = validateDateOfBirth;
exports.normalizePhonePayload = normalizePhonePayload;
exports.upsertUserByPhone = upsertUserByPhone;
exports.requestPhoneOtp = requestPhoneOtp;
exports.verifyPhoneOtp = verifyPhoneOtp;
exports.verifyOtpSessionToken = verifyOtpSessionToken;
const crypto_1 = require("crypto");
const db_1 = __importDefault(require("../config/db"));
const crypto_2 = require("../utils/crypto");
const validators_1 = require("../utils/validators");
function validatePhoneNumber(phone) {
    return /^\d{10}$/.test(phone);
}
function validatePanNumber(pan) {
    return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan);
}
function validateDateOfBirth(dob) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
        return false;
    }
    const date = new Date(`${dob}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(dob);
}
function normalizePhonePayload(payload) {
    return {
        phone: String(payload.phone || '').trim(),
        name: String(payload.name || '').trim() || undefined,
        pan: String(payload.pan || '').trim().toUpperCase() || undefined,
        dob: String(payload.dob || '').trim() || undefined,
        sessionToken: String(payload.sessionToken || '').trim() || undefined
    };
}
function hasRequiredUserDetails(payload) {
    return Boolean(payload.name && payload.pan && payload.dob);
}
async function upsertUserByPhone(payload) {
    const shouldActivateUser = hasRequiredUserDetails(payload);
    const result = await db_1.default.query(`
      INSERT INTO users (id, mobile_number, full_name, pan, date_of_birth, is_active)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (mobile_number) DO UPDATE
      SET
        full_name = COALESCE(EXCLUDED.full_name, users.full_name),
        pan = COALESCE(EXCLUDED.pan, users.pan),
        date_of_birth = COALESCE(EXCLUDED.date_of_birth, users.date_of_birth),
        is_active = CASE
          WHEN
            COALESCE(EXCLUDED.full_name, users.full_name) IS NOT NULL
            AND COALESCE(EXCLUDED.pan, users.pan) IS NOT NULL
            AND COALESCE(EXCLUDED.date_of_birth, users.date_of_birth) IS NOT NULL
          THEN TRUE
          ELSE FALSE
        END,
        updated_at = NOW()
      RETURNING id, mobile_number, full_name, pan, date_of_birth, is_active, created_at, updated_at
    `, [
        (0, crypto_1.randomUUID)(),
        payload.phone,
        payload.name || null,
        payload.pan || null,
        payload.dob || null,
        shouldActivateUser
    ]);
    return result.rows[0];
}
const DEFAULT_OTP = process.env.DEFAULT_OTP || '000000';
const OTP_EXPIRY_MINUTES = 10;
async function sendOtpSms(phone, otp) {
    // TODO: replace this with the OTP service URL integration.
    console.log(`[dev-otp] ${phone}: ${otp}`);
}
async function requestPhoneOtp(phone) {
    if (!validatePhoneNumber(phone)) {
        throw new Error('Invalid phone number format.');
    }
    const otp = DEFAULT_OTP;
    const otpHash = (0, crypto_2.hashOtp)(phone, otp);
    const result = await db_1.default.query(`
      INSERT INTO phone_otps (mobile_number, otp_hash, expires_at)
      VALUES ($1, $2, NOW() + ($3 || ' minutes')::INTERVAL)
      RETURNING expires_at
    `, [phone, otpHash, OTP_EXPIRY_MINUTES]);
    await sendOtpSms(phone, otp);
    return {
        phone,
        expiresAt: result.rows[0].expires_at,
        devOtp: otp
    };
}
async function verifyPhoneOtp(phone, otp) {
    if (!validatePhoneNumber(phone)) {
        throw new Error('Invalid phone number format.');
    }
    if (!(0, validators_1.validateOtp)(otp)) {
        throw new Error('Invalid OTP format.');
    }
    const result = await db_1.default.query(`
      SELECT id, otp_hash, expires_at, used_at
      FROM phone_otps
      WHERE mobile_number = $1
      ORDER BY created_at DESC
      LIMIT 1
    `, [phone]);
    const otpRecord = result.rows[0];
    if (!otpRecord || otpRecord.used_at || new Date(otpRecord.expires_at).getTime() < Date.now()) {
        throw new Error('OTP expired or not found.');
    }
    const incomingHash = (0, crypto_2.hashOtp)(phone, otp);
    if (!(0, crypto_2.timingSafeEqualHex)(incomingHash, otpRecord.otp_hash)) {
        throw new Error('Invalid OTP.');
    }
    const sessionToken = (0, crypto_2.generateSessionToken)();
    const sessionTokenHash = (0, crypto_2.hashSessionToken)(sessionToken);
    await db_1.default.query(`
      UPDATE phone_otps
      SET used_at = NOW(), session_token_hash = $2
      WHERE id = $1
    `, [otpRecord.id, sessionTokenHash]);
    return {
        phone,
        sessionToken
    };
}
async function verifyOtpSessionToken(phone, sessionToken) {
    if (!validatePhoneNumber(phone) || !sessionToken) {
        return false;
    }
    const result = await db_1.default.query(`
      SELECT session_token_hash
      FROM phone_otps
      WHERE mobile_number = $1
        AND used_at IS NOT NULL
        AND session_token_hash IS NOT NULL
        AND expires_at >= NOW()
      ORDER BY used_at DESC
      LIMIT 1
    `, [phone]);
    const otpSession = result.rows[0];
    if (!otpSession) {
        return false;
    }
    const incomingHash = (0, crypto_2.hashSessionToken)(sessionToken);
    return (0, crypto_2.timingSafeEqualHex)(incomingHash, otpSession.session_token_hash);
}
