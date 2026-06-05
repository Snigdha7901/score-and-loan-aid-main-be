import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requestOtp, submitPhoneNumber, verifyOtp } from '../controllers/phoneController';

const router = Router();

const otpRequestLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many OTP requests. Please try again after some time.' }
});

router.post('/request-otp', otpRequestLimiter, requestOtp);
router.post('/send-otp', otpRequestLimiter, requestOtp);
router.post('/verify-otp', verifyOtp);
router.post('/submit-phone', submitPhoneNumber);

export default router;
