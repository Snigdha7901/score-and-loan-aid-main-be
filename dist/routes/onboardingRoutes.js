"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const onboardingController_1 = require("../controllers/onboardingController");
const onboardingRouter = (0, express_1.Router)();
const otpRequestLimiter = (0, express_rate_limit_1.default)({
    windowMs: 5 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many OTP requests. Please try again after some time.' }
});
onboardingRouter.post('/send-otp', otpRequestLimiter, onboardingController_1.requestOtp);
onboardingRouter.post('/verify-otp', onboardingController_1.verifyOtp);
onboardingRouter.post('/verify-pan', onboardingController_1.verifyPanDetails);
onboardingRouter.post('/submit-user-details', onboardingController_1.submitUserDetails);
exports.default = onboardingRouter;
