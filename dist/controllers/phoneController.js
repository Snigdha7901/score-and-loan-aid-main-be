"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyOtp = exports.requestOtp = exports.submitPhoneNumber = void 0;
const phoneService_1 = require("../services/phoneService");
const paymentService_1 = require("../services/paymentService");
const submitPhoneNumber = async (req, res) => {
    try {
        const payload = (0, phoneService_1.normalizePhonePayload)(req.body);
        if (!(0, phoneService_1.validatePhoneNumber)(payload.phone)) {
            return res.status(400).json({ error: 'Invalid phone number format.' });
        }
        if (!payload.sessionToken) {
            return res.status(401).json({ error: 'OTP verification is required before saving details.' });
        }
        const isOtpSessionValid = await (0, phoneService_1.verifyOtpSessionToken)(payload.phone, payload.sessionToken);
        if (!isOtpSessionValid) {
            return res.status(401).json({ error: 'Invalid or expired OTP session.' });
        }
        if (payload.name !== undefined && payload.name.length < 2) {
            return res.status(400).json({ error: 'Name must be at least 2 characters long.' });
        }
        if (payload.pan !== undefined && !(0, phoneService_1.validatePanNumber)(payload.pan)) {
            return res.status(400).json({ error: 'Invalid PAN number format.' });
        }
        if (payload.dob !== undefined && !(0, phoneService_1.validateDateOfBirth)(payload.dob)) {
            return res.status(400).json({ error: 'DOB must be in YYYY-MM-DD format.' });
        }
        const user = await (0, phoneService_1.upsertUserByPhone)(payload);
        const subscriber = await (0, paymentService_1.findSubscriberByUserId)(user.id);
        const isSubscriber = Boolean(subscriber);
        return res.status(200).json({
            message: isSubscriber
                ? 'Subscriber found. Redirect to home.'
                : user.is_active
                    ? 'User details saved.'
                    : 'User details incomplete.',
            isSubscriber,
            requiresDetails: !user.is_active,
            redirectTo: isSubscriber && user.is_active ? 'home' : null,
            user: {
                id: user.id,
                phone: user.mobile_number,
                name: user.full_name,
                pan: user.pan,
                dob: user.date_of_birth,
                isActive: user.is_active
            }
        });
    }
    catch (err) {
        console.log(err);
        return res.status(503).json({
            error: 'Failed to save user details.',
            details: err instanceof Error ? err.message : err
        });
    }
};
exports.submitPhoneNumber = submitPhoneNumber;
const requestOtp = async (req, res) => {
    try {
        const phone = String(req.body.phone || '').trim();
        console.log(`[request-otp] received phone=${phone}`);
        const result = await (0, phoneService_1.requestPhoneOtp)(phone);
        return res.status(200).json({
            message: 'OTP sent successfully.',
            phone: result.phone,
            expiresAt: result.expiresAt,
            devOtp: result.devOtp
        });
    }
    catch (err) {
        if (err instanceof phoneService_1.OtpThrottleError) {
            if (err.retryAfterSeconds) {
                res.setHeader('Retry-After', String(err.retryAfterSeconds));
            }
            return res.status(429).json({
                error: err.message,
                retryAfterSeconds: err.retryAfterSeconds
            });
        }
        return res.status(400).json({
            error: err instanceof Error ? err.message : err
        });
    }
};
exports.requestOtp = requestOtp;
const verifyOtp = async (req, res) => {
    try {
        const phone = String(req.body.phone || '').trim();
        const otp = String(req.body.otp || '').trim();
        const result = await (0, phoneService_1.verifyPhoneOtp)(phone, otp);
        const user = await (0, phoneService_1.upsertUserByPhone)({ phone: result.phone });
        const subscriber = await (0, paymentService_1.findSubscriberByUserId)(user.id);
        const isSubscriber = Boolean(subscriber);
        return res.status(200).json({
            message: 'OTP verified successfully.',
            phone: result.phone,
            sessionToken: result.sessionToken,
            failedAttempt: result.failedAttempt,
            isBlocked: result.isBlocked,
            isSubscriber,
            requiresDetails: !user.is_active,
            redirectTo: isSubscriber && user.is_active ? 'home' : null,
            user: {
                id: user.id,
                phone: user.mobile_number,
                name: user.full_name,
                pan: user.pan,
                dob: user.date_of_birth,
                isActive: user.is_active
            }
        });
    }
    catch (err) {
        if (err instanceof phoneService_1.OtpVerificationError) {
            return res.status(err.isBlocked ? 403 : 400).json({
                error: err.message,
                failedAttempt: err.failedAttempt,
                isBlocked: err.isBlocked
            });
        }
        return res.status(400).json({
            error: err instanceof Error ? err.message : err,
            failedAttempt: 0,
            isBlocked: false
        });
    }
};
exports.verifyOtp = verifyOtp;
