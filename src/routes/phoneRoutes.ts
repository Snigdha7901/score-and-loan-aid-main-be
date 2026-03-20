import { Router } from 'express';
import { submitPhoneNumber } from '../controllers/phoneController';

const router = Router();

router.post('/submit-phone', submitPhoneNumber);

export default router;
