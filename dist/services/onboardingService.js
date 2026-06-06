"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PanVerificationError = exports.OtpVerificationError = exports.OtpThrottleError = void 0;
exports.validatePhoneNumber = validatePhoneNumber;
exports.normalizePhoneNumber = normalizePhoneNumber;
exports.validatePanNumber = validatePanNumber;
exports.validateDateOfBirth = validateDateOfBirth;
exports.normalizePhonePayload = normalizePhonePayload;
exports.upsertUserByPhone = upsertUserByPhone;
exports.requestPhoneOtp = requestPhoneOtp;
exports.verifyPhoneOtp = verifyPhoneOtp;
exports.verifyOtpSessionToken = verifyOtpSessionToken;
exports.verifyPan = verifyPan;
const axios_1 = __importDefault(require("axios"));
const crypto_1 = require("crypto");
const db_1 = __importDefault(require("../config/db"));
const env_1 = require("../config/env");
const phone_1 = require("../config/phone");
const qikberrySmsProvider_1 = require("../config/qikberrySmsProvider");
const redis_1 = require("../config/redis");
const finboxPanProvider_1 = require("../config/finboxPanProvider");
const crypto_2 = require("../utils/crypto");
const validators_1 = require("../utils/validators");
const OTP_REDIS_TTL_SECONDS = 10 * 60;
function validatePhoneNumber(phone) {
    return normalizePhoneNumber(phone) !== null;
}
function normalizePhoneNumber(phone) {
    const trimmedPhone = String(phone || '').trim();
    const localPhone = trimmedPhone.startsWith('+91') ? trimmedPhone.slice(3) : trimmedPhone;
    return /^\d{10}$/.test(localPhone) ? localPhone : null;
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
    const phone = String(payload.phone || '').trim();
    return {
        phone: normalizePhoneNumber(phone) || phone,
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
class OtpThrottleError extends Error {
    constructor(message, retryAfterSeconds) {
        super(message);
        this.retryAfterSeconds = retryAfterSeconds;
        this.name = 'OtpThrottleError';
    }
}
exports.OtpThrottleError = OtpThrottleError;
class OtpVerificationError extends Error {
    constructor(message, failedAttempt, isBlocked) {
        super(message);
        this.failedAttempt = failedAttempt;
        this.isBlocked = isBlocked;
        this.name = 'OtpVerificationError';
    }
}
exports.OtpVerificationError = OtpVerificationError;
class PanVerificationError extends Error {
    constructor(message, statusCode = 502) {
        super(message);
        this.statusCode = statusCode;
        this.name = 'PanVerificationError';
    }
}
exports.PanVerificationError = PanVerificationError;
function maskPhone(phone) {
    return phone.length > 4 ? `${phone.slice(0, 3)}***${phone.slice(-2)}` : phone;
}
function buildOtpSmsMessage(otp) {
    return qikberrySmsProvider_1.qikberrySmsConfig.message.replace('{{1}}', otp);
}
async function sendOtpSms(phone, otp) {
    if (!(0, qikberrySmsProvider_1.isQikberrySmsConfigured)()) {
        if ((0, env_1.isProduction)()) {
            throw new Error('SMS service is not configured.');
        }
        console.log(`[dev-otp] ${phone}: ${otp}`);
        return;
    }
    try {
        const recipientPhone = (0, phone_1.formatPhoneWithCountryCode)(phone);
        const response = await axios_1.default.post(qikberrySmsProvider_1.qikberrySmsConfig.url, {
            to: recipientPhone,
            sender: qikberrySmsProvider_1.qikberrySmsConfig.sender,
            service: qikberrySmsProvider_1.qikberrySmsConfig.service,
            template_id: qikberrySmsProvider_1.qikberrySmsConfig.templateId,
            message: buildOtpSmsMessage(otp)
        }, {
            headers: {
                Authorization: `Bearer ${qikberrySmsProvider_1.qikberrySmsConfig.token}`,
                'Content-Type': 'application/json'
            }
        });
        const messageId = response.data.data?.[0]?.message_id;
        console.log(`[qikberry-sms] accepted sender=${qikberrySmsProvider_1.qikberrySmsConfig.sender} to=${maskPhone(recipientPhone)} messageId=${messageId || 'n/a'}`);
    }
    catch (err) {
        if (err instanceof Error) {
            const axiosError = err;
            const status = axiosError.response?.status;
            const responseData = axiosError.response?.data;
            const details = typeof responseData === 'string' ? responseData : JSON.stringify(responseData || err.message);
            throw new Error(`Failed to send OTP SMS${status ? ` (${status})` : ''}: ${details}`);
        }
        throw err;
    }
}
function generateOtp() {
    return qikberrySmsProvider_1.otpConfig.defaultOtp || String((0, crypto_1.randomInt)(100000, 1000000));
}
function getOtpKey(phone) {
    return `otp:${phone}`;
}
function getOtpCooldownKey(phone) {
    return `otp:cooldown:${phone}`;
}
function getOtpHourlyKey(phone) {
    return `otp:hourly:${phone}`;
}
function getOtpSessionKey(phone) {
    return `otp:session:${phone}`;
}
function getOtpFailedAttemptKey(phone) {
    return `otp:failed-attempts:${phone}`;
}
function getOtpBlockedKey(phone) {
    return `otp:blocked:${phone}`;
}
async function assertCanRequestOtp(phone) {
    const redis = await (0, redis_1.getRedisClient)();
    const isBlocked = await redis.get(getOtpBlockedKey(phone));
    if (isBlocked) {
        const blockTtl = await redis.ttl(getOtpBlockedKey(phone));
        throw new OtpThrottleError('Phone number is blocked due to too many failed OTP attempts.', blockTtl > 0 ? blockTtl : undefined);
    }
    const cooldownTtl = await redis.ttl(getOtpCooldownKey(phone));
    if (cooldownTtl > 0) {
        throw new OtpThrottleError(`Please wait ${cooldownTtl} seconds before requesting another OTP.`, cooldownTtl);
    }
    const hourlyKey = getOtpHourlyKey(phone);
    const requestsLastHour = Number((await redis.get(hourlyKey)) || 0);
    if (requestsLastHour >= qikberrySmsProvider_1.otpConfig.maxRequestsPerHour) {
        throw new OtpThrottleError('Too many OTP requests. Please try again after some time.');
    }
}
async function requestPhoneOtp(phone) {
    const normalizedPhone = normalizePhoneNumber(phone);
    if (!normalizedPhone) {
        throw new Error('Invalid phone number format.');
    }
    await assertCanRequestOtp(normalizedPhone);
    const otp = generateOtp();
    const otpHash = (0, crypto_2.hashOtp)(normalizedPhone, otp);
    const redis = await (0, redis_1.getRedisClient)();
    const expiresAt = new Date(Date.now() + OTP_REDIS_TTL_SECONDS * 1000).toISOString();
    const hourlyKey = getOtpHourlyKey(normalizedPhone);
    const requestsLastHour = await redis.incr(hourlyKey);
    if (requestsLastHour === 1) {
        await redis.expire(hourlyKey, 60 * 60);
    }
    await redis.set(getOtpKey(normalizedPhone), otpHash, {
        EX: OTP_REDIS_TTL_SECONDS
    });
    await redis.del(getOtpFailedAttemptKey(normalizedPhone));
    await redis.set(getOtpCooldownKey(normalizedPhone), '1', {
        EX: qikberrySmsProvider_1.otpConfig.requestCooldownSeconds
    });
    await sendOtpSms(normalizedPhone, otp);
    return {
        phone: normalizedPhone,
        expiresAt,
        devOtp: (0, env_1.isProduction)() ? undefined : otp
    };
}
async function verifyPhoneOtp(phone, otp) {
    const normalizedPhone = normalizePhoneNumber(phone);
    if (!normalizedPhone) {
        throw new Error('Invalid phone number format.');
    }
    if (!(0, validators_1.validateOtp)(otp)) {
        console.log(`Invalid OTP format for phone ${phone}: ${otp}`);
        throw new Error('Invalid OTP format.');
    }
    const redis = await (0, redis_1.getRedisClient)();
    const blockedKey = getOtpBlockedKey(normalizedPhone);
    const isAlreadyBlocked = await redis.get(blockedKey);
    if (isAlreadyBlocked) {
        throw new OtpVerificationError('Phone number is blocked due to too many failed OTP attempts.', qikberrySmsProvider_1.otpConfig.maxFailedVerifyAttempts, true);
    }
    const otpHash = await redis.get(getOtpKey(normalizedPhone));
    if (!otpHash) {
        throw new Error('OTP expired or not found.');
    }
    const incomingHash = (0, crypto_2.hashOtp)(normalizedPhone, otp);
    if (!(0, crypto_2.timingSafeEqualHex)(incomingHash, otpHash)) {
        const failedAttemptKey = getOtpFailedAttemptKey(normalizedPhone);
        const failedAttempt = await redis.incr(failedAttemptKey);
        if (failedAttempt === 1) {
            await redis.expire(failedAttemptKey, OTP_REDIS_TTL_SECONDS);
        }
        const isBlocked = failedAttempt >= qikberrySmsProvider_1.otpConfig.maxFailedVerifyAttempts;
        if (isBlocked) {
            await redis.set(blockedKey, '1', {
                EX: OTP_REDIS_TTL_SECONDS
            });
            await redis.del(getOtpKey(normalizedPhone));
        }
        throw new OtpVerificationError('Invalid OTP.', failedAttempt, isBlocked);
    }
    const sessionToken = (0, crypto_2.generateSessionToken)();
    const sessionTokenHash = (0, crypto_2.hashSessionToken)(sessionToken);
    await redis.del(getOtpKey(normalizedPhone));
    await redis.del(getOtpFailedAttemptKey(normalizedPhone));
    await redis.del(blockedKey);
    await redis.set(getOtpSessionKey(normalizedPhone), sessionTokenHash, {
        EX: qikberrySmsProvider_1.otpConfig.sessionTtlSeconds
    });
    return {
        phone: normalizedPhone,
        sessionToken,
        failedAttempt: 0,
        isBlocked: false
    };
}
async function verifyOtpSessionToken(phone, sessionToken) {
    const normalizedPhone = normalizePhoneNumber(phone);
    if (!normalizedPhone || !sessionToken) {
        return false;
    }
    const redis = await (0, redis_1.getRedisClient)();
    const sessionTokenHash = await redis.get(getOtpSessionKey(normalizedPhone));
    if (!sessionTokenHash) {
        return false;
    }
    const incomingHash = (0, crypto_2.hashSessionToken)(sessionToken);
    return (0, crypto_2.timingSafeEqualHex)(incomingHash, sessionTokenHash);
}
async function verifyPan(pan) {
    const normalizedPan = String(pan || '').trim().toUpperCase();
    (0, finboxPanProvider_1.assertFinboxPanConfigured)();
    try {
        const { data } = await axios_1.default.post(finboxPanProvider_1.finboxPanConfig.endpoint, {
            serviceID: finboxPanProvider_1.finboxPanConfig.serviceId,
            data: {
                pan: normalizedPan,
                consent: 'Y',
                consent_text: finboxPanProvider_1.finboxPanConfig.consentText
            },
            requestID: (0, crypto_1.randomUUID)(),
            vendorSwitch: {
                enabled: finboxPanProvider_1.finboxPanConfig.vendorSwitchEnabled
            }
        }, {
            headers: {
                'Content-Type': 'application/json',
                clientId: finboxPanProvider_1.finboxPanConfig.clientId
            },
            timeout: 20000
        });
        if (data.status === 1) {
            return {
                pan: data.result?.pan || normalizedPan,
                isVerified: true,
                status: data.status,
                statusDescription: data.message,
                registeredName: data.result?.full_name
            };
        }
        if (data.status === 2 || data.status === 3) {
            return {
                pan: normalizedPan,
                isVerified: false,
                status: data.status,
                statusDescription: data.message || (data.status === 3 ? 'Inactive PAN' : 'Invalid PAN')
            };
        }
        throw new PanVerificationError(`PAN verification failed${data.status ? ` (${data.status})` : ''}: ${data.message || 'Unexpected response'}`);
    }
    catch (err) {
        const axiosError = err;
        if (axiosError.response || axiosError.request) {
            const details = typeof axiosError.response?.data === 'string'
                ? axiosError.response.data
                : JSON.stringify(axiosError.response?.data || axiosError.message);
            throw new PanVerificationError(`PAN verification request failed${axiosError.response?.status ? ` (${axiosError.response.status})` : ''}: ${details}`);
        }
        throw new PanVerificationError(`PAN verification request failed: ${err instanceof Error ? err.message : String(err)}`);
    }
}
