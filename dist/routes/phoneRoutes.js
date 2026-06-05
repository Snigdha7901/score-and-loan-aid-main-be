"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const phoneController_1 = require("../controllers/phoneController");
const router = (0, express_1.Router)();
const otpRequestLimiter = (0, express_rate_limit_1.default)({
    windowMs: 5 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many OTP requests. Please try again after some time.' }
});
router.post('/request-otp', otpRequestLimiter, phoneController_1.requestOtp);
router.post('/send-otp', otpRequestLimiter, phoneController_1.requestOtp);
router.post('/verify-otp', phoneController_1.verifyOtp);
router.post('/submit-phone', phoneController_1.submitPhoneNumber);
exports.default = router;
