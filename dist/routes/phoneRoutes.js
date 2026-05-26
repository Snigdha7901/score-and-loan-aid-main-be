"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const phoneController_1 = require("../controllers/phoneController");
const router = (0, express_1.Router)();
router.post('/request-otp', phoneController_1.requestOtp);
router.post('/verify-otp', phoneController_1.verifyOtp);
router.post('/submit-phone', phoneController_1.submitPhoneNumber);
exports.default = router;
