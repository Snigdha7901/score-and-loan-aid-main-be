import { Request, Response } from 'express';
import {
  createDefaultSubscriberAfterPayment,
  normalizeMockPaymentPayload,
  SubscriberRecord
} from '../services/paymentService';

export const markMockPaymentSuccessful = async (
  req: Request,
  res: Response<{ message: string; subscriber: SubscriberRecord } | { error: string; details?: unknown }>
) => {
  try {
    const payload = normalizeMockPaymentPayload(req.body);
    const subscriber = await createDefaultSubscriberAfterPayment(payload);

    return res.status(201).json({
      message: 'Mock payment successful. Subscriber created.',
      subscriber
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create subscriber';
    const statusCode = message === 'userId or phone is required' ? 400 : 500;

    return res.status(statusCode).json({
      error: 'Failed to process mock payment',
      details: message
    });
  }
};
