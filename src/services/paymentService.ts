import pool from '../config/db';
import { SubmitPhonePayload, upsertUserByPhone } from './onboardingService';

export type SubscriberRecord = {
  id: string;
  subscriber_id: number;
  subscription_status: 'active' | 'cancelled' | 'paused';
  last_payment: string | null;
  gender: string | null;
  city: string | null;
  address: string | null;
  created_at: string;
};

export type MockPaymentPayload = {
  userId?: string;
  phone?: string;
  name?: string;
  pan?: string;
  dob?: string;
};

export function normalizeMockPaymentPayload(payload: Record<string, unknown>): MockPaymentPayload {
  return {
    userId: String(payload.userId || '').trim() || undefined,
    phone: String(payload.phone || '').trim() || undefined,
    name: String(payload.name || '').trim() || undefined,
    pan: String(payload.pan || '').trim().toUpperCase() || undefined,
    dob: String(payload.dob || '').trim() || undefined
  };
}

async function resolvePaymentUserId(payload: MockPaymentPayload): Promise<string> {
  if (payload.userId) {
    return payload.userId;
  }

  if (!payload.phone) {
    throw new Error('userId or phone is required');
  }

  const userPayload: SubmitPhonePayload = {
    phone: payload.phone,
    name: payload.name,
    pan: payload.pan,
    dob: payload.dob
  };
  const user = await upsertUserByPhone(userPayload);

  return user.id;
}

export async function createDefaultSubscriberAfterPayment(
  payload: MockPaymentPayload
): Promise<SubscriberRecord> {
  const userId = await resolvePaymentUserId(payload);

  const result = await pool.query<SubscriberRecord>(
    `
      INSERT INTO subscribers (id, subscription_status, last_payment)
      VALUES ($1, 'active', NOW())
      ON CONFLICT (id) DO UPDATE
      SET
        subscription_status = 'active',
        last_payment = NOW()
      RETURNING id, subscriber_id, subscription_status, last_payment, gender, city, address, created_at
    `,
    [userId]
  );

  return result.rows[0];
}

export async function findSubscriberByUserId(userId: string): Promise<SubscriberRecord | null> {
  const result = await pool.query<SubscriberRecord>(
    `
      SELECT id, subscriber_id, subscription_status, last_payment, gender, city, address, created_at
      FROM subscribers
      WHERE id = $1
      LIMIT 1
    `,
    [userId]
  );

  return result.rows[0] || null;
}
