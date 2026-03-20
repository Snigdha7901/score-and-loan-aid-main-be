import { Router } from 'express';
import { processExperianRequest } from '../controllers/experianController';

const router = Router();

router.post('/experian', processExperianRequest);

export default router;
