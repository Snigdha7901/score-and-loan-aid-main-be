import { Request, Response } from 'express';
import {
  buildExperianRequestPayload,
  getExperianResponse,
  SurepassExperianResponse
} from '../services/experianService';
import { saveExperianReport } from '../services/reportService';

export const processExperianRequest = async (
  req: Request,
  res: Response<SurepassExperianResponse | { error: string; details?: unknown }>
) => {
  try {
    const payload = buildExperianRequestPayload(req.body);

    if (!payload.name || !payload.mobile || !payload.pan) {
      return res.status(400).json({
        error: 'name, mobile and pan are required'
      });
    }

    if (payload.consent !== 'Y') {
      return res.status(400).json({
        error: 'consent must be Y'
      });
    }

    const json = await getExperianResponse(payload);
    await saveExperianReport(payload, json);

    return res.json(json);
  } catch (err) {
    return res.status(500).json({
      error: 'Failed to process Experian request',
      details: err instanceof Error ? err.message : err
    });
  }
};
