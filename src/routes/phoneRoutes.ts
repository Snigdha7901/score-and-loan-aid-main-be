import { Router } from 'express';
import { requestOtp, submitPhoneNumber, verifyOtp } from '../controllers/phoneController';

const router = Router();

router.post('/request-otp', requestOtp);
router.post('/verify-otp', verifyOtp);
router.post('/submit-phone', submitPhoneNumber);

export default router;
