import { Router } from 'express';
import { markMockPaymentSuccessful } from '../controllers/paymentController';

const router = Router();

router.post('/payments/mock-success', markMockPaymentSuccessful);

export default router;
