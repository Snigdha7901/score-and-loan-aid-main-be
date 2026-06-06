import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  requestOtp,
  submitUserDetails,
  verifyOtp,
  verifyPanDetails
} from '../controllers/onboardingController';

const onboardingRouter = Router();

const otpRequestLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many OTP requests. Please try again after some time.' }
});

onboardingRouter.post('/send-otp', otpRequestLimiter, requestOtp);
onboardingRouter.post('/verify-otp', verifyOtp);
onboardingRouter.post('/verify-pan', verifyPanDetails);
onboardingRouter.post('/submit-user-details', submitUserDetails);

export default onboardingRouter;
