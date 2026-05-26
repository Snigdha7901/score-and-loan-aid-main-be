"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateMobileNumber = validateMobileNumber;
exports.validateOtp = validateOtp;
exports.normalizeConsentType = normalizeConsentType;
function validateMobileNumber(phone) {
    return /^\d{10}$/.test(phone);
}
function validateOtp(otp) {
    return /^\d{6}$/.test(otp);
}
function normalizeConsentType(type) {
    const normalized = String(type || '').trim().toLowerCase();
    if (!['bureau_pull', 'lender_sharing', 'marketing'].includes(normalized)) {
        throw new Error('Invalid consent type');
    }
    return normalized;
}
