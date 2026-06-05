"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.qikberrySmsConfig = exports.otpConfig = void 0;
exports.isQikberrySmsConfigured = isQikberrySmsConfigured;
const env_1 = require("./env");
exports.otpConfig = {
    defaultOtp: (0, env_1.getEnvValue)('DEFAULT_OTP'),
    requestCooldownSeconds: Number((0, env_1.getEnvValue)('OTP_REQUEST_COOLDOWN_SECONDS') || 30),
    maxRequestsPerHour: Number((0, env_1.getEnvValue)('OTP_MAX_REQUESTS_PER_HOUR') || 5),
    maxFailedVerifyAttempts: Number((0, env_1.getEnvValue)('OTP_MAX_FAILED_VERIFY_ATTEMPTS') || 5),
    sessionTtlSeconds: Number((0, env_1.getEnvValue)('OTP_SESSION_TTL_SECONDS') || 900)
};
exports.qikberrySmsConfig = {
    url: (0, env_1.getEnvValue)('QIKBERRY_SMS_URL') || 'https://rest.qikberry.ai/v1/sms/messages',
    token: (0, env_1.getEnvValue)('QIKBERRY_SMS_TOKEN'),
    sender: (0, env_1.getEnvValue)('QIKBERRY_SMS_SENDER'),
    service: (0, env_1.getEnvValue)('QIKBERRY_SMS_SERVICE') || 'SI',
    templateId: (0, env_1.getEnvValue)('QIKBERRY_SMS_TEMPLATE_ID'),
    message: (0, env_1.getEnvValue)('QIKBERRY_SMS_MESSAGE') ||
        'Your one time password - OTP is {{1}} to sign in to your account'
};
function isQikberrySmsConfigured() {
    return Boolean(exports.qikberrySmsConfig.token && exports.qikberrySmsConfig.sender && exports.qikberrySmsConfig.templateId);
}
