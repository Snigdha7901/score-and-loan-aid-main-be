import { Router } from 'express';
import { downloadReport } from '../controllers/reportController';

const router = Router();

router.get('/downloads', downloadReport);

export default router;
