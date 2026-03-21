import { randomUUID } from 'crypto';
import pool from '../config/db';

export type SubmitPhonePayload = {
  phone: string;
  name?: string;
  pan?: string;
  dob?: string;
};

export type UserRecord = {
  id: string;
  mobile_number: string;
  full_name: string | null;
  pan: string | null;
  date_of_birth: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

let usersTableInitialized = false;

export function validatePhoneNumber(phone: string): boolean {
  return /^\d{10}$/.test(phone);
}

export function validatePanNumber(pan: string): boolean {
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan);
}

export function validateDateOfBirth(dob: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return false;
  }

  const date = new Date(`${dob}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(dob);
}

export function normalizePhonePayload(payload: Record<string, unknown>): SubmitPhonePayload {
  return {
    phone: String(payload.phone || '').trim(),
    name: String(payload.name || '').trim() || undefined,
    pan: String(payload.pan || '').trim().toUpperCase() || undefined,
    dob: String(payload.dob || '').trim() || undefined
  };
}

export async function initializeUsersTable(): Promise<void> {
  if (usersTableInitialized) {
    return;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY,
      mobile_number VARCHAR(20) UNIQUE NOT NULL,
      full_name VARCHAR(150),
      pan VARCHAR(10),
      date_of_birth DATE,
      is_active BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  usersTableInitialized = true;
}

export async function upsertUserByPhone(payload: SubmitPhonePayload): Promise<UserRecord> {
  const result = await pool.query<UserRecord>(
    `
      INSERT INTO users (id, mobile_number, full_name, pan, date_of_birth, is_active)
      VALUES ($1, $2, $3, $4, $5, FALSE)
      ON CONFLICT (mobile_number) DO UPDATE
      SET
        full_name = COALESCE(EXCLUDED.full_name, users.full_name),
        pan = COALESCE(EXCLUDED.pan, users.pan),
        date_of_birth = COALESCE(EXCLUDED.date_of_birth, users.date_of_birth),
        updated_at = NOW()
      RETURNING id, mobile_number, full_name, pan, date_of_birth, is_active, created_at, updated_at
    `,
    [
      randomUUID(),
      payload.phone,
      payload.name || null,
      payload.pan || null,
      payload.dob || null
    ]
  );

  return result.rows[0];
}
