import { randomUUID } from 'crypto';
import pool from '../config/db';
import {
  generateSessionToken,
  hashOtp,
  hashSessionToken,
  timingSafeEqualHex
} from '../utils/crypto';
import { validateOtp } from '../utils/validators';

export type SubmitPhonePayload = {
  phone: string;
  name?: string;
  pan?: string;
  dob?: string;
  sessionToken?: string;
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
    dob: String(payload.dob || '').trim() || undefined,
    sessionToken: String(payload.sessionToken || '').trim() || undefined
  };
}

function hasRequiredUserDetails(payload: SubmitPhonePayload): boolean {
  return Boolean(payload.name && payload.pan && payload.dob);
}

export async function upsertUserByPhone(payload: SubmitPhonePayload): Promise<UserRecord> {
  const shouldActivateUser = hasRequiredUserDetails(payload);

  const result = await pool.query<UserRecord>(
    `
      INSERT INTO users (id, mobile_number, full_name, pan, date_of_birth, is_active)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (mobile_number) DO UPDATE
      SET
        full_name = COALESCE(EXCLUDED.full_name, users.full_name),
        pan = COALESCE(EXCLUDED.pan, users.pan),
        date_of_birth = COALESCE(EXCLUDED.date_of_birth, users.date_of_birth),
        is_active = CASE
          WHEN
            COALESCE(EXCLUDED.full_name, users.full_name) IS NOT NULL
            AND COALESCE(EXCLUDED.pan, users.pan) IS NOT NULL
            AND COALESCE(EXCLUDED.date_of_birth, users.date_of_birth) IS NOT NULL
          THEN TRUE
          ELSE FALSE
        END,
        updated_at = NOW()
      RETURNING id, mobile_number, full_name, pan, date_of_birth, is_active, created_at, updated_at
    `,
    [
      randomUUID(),
      payload.phone,
      payload.name || null,
      payload.pan || null,
      payload.dob || null,
      shouldActivateUser
    ]
  );

  return result.rows[0];
}

const DEFAULT_OTP = process.env.DEFAULT_OTP || '000000';
const OTP_EXPIRY_MINUTES = 10;

export type RequestOtpResult = {
  phone: string;
  expiresAt: string;
  devOtp?: string;
};

export type VerifyOtpResult = {
  phone: string;
  sessionToken: string;
};

async function sendOtpSms(phone: string, otp: string): Promise<void> {
  // TODO: replace this with the OTP service URL integration.
  console.log(`[dev-otp] ${phone}: ${otp}`);
}

export async function requestPhoneOtp(phone: string): Promise<RequestOtpResult> {
  if (!validatePhoneNumber(phone)) {
    throw new Error('Invalid phone number format.');
  }

  const otp = DEFAULT_OTP;
  const otpHash = hashOtp(phone, otp);

  const result = await pool.query<{ expires_at: string }>(
    `
      INSERT INTO phone_otps (mobile_number, otp_hash, expires_at)
      VALUES ($1, $2, NOW() + ($3 || ' minutes')::INTERVAL)
      RETURNING expires_at
    `,
    [phone, otpHash, OTP_EXPIRY_MINUTES]
  );

  await sendOtpSms(phone, otp);

  return {
    phone,
    expiresAt: result.rows[0].expires_at,
    devOtp: otp
  };
}

export async function verifyPhoneOtp(phone: string, otp: string): Promise<VerifyOtpResult> {
  if (!validatePhoneNumber(phone)) {
    throw new Error('Invalid phone number format.');
  }

  if (!validateOtp(otp)) {
    throw new Error('Invalid OTP format.');
  }

  const result = await pool.query<{
    id: number;
    otp_hash: string;
    expires_at: string;
    used_at: string | null;
  }>(
    `
      SELECT id, otp_hash, expires_at, used_at
      FROM phone_otps
      WHERE mobile_number = $1
      ORDER BY created_at DESC
      LIMIT 1
    `,
    [phone]
  );

  const otpRecord = result.rows[0];
  if (!otpRecord || otpRecord.used_at || new Date(otpRecord.expires_at).getTime() < Date.now()) {
    throw new Error('OTP expired or not found.');
  }

  const incomingHash = hashOtp(phone, otp);
  if (!timingSafeEqualHex(incomingHash, otpRecord.otp_hash)) {
    throw new Error('Invalid OTP.');
  }

  const sessionToken = generateSessionToken();
  const sessionTokenHash = hashSessionToken(sessionToken);

  await pool.query(
    `
      UPDATE phone_otps
      SET used_at = NOW(), session_token_hash = $2
      WHERE id = $1
    `,
    [otpRecord.id, sessionTokenHash]
  );

  return {
    phone,
    sessionToken
  };
}

export async function verifyOtpSessionToken(phone: string, sessionToken: string): Promise<boolean> {
  if (!validatePhoneNumber(phone) || !sessionToken) {
    return false;
  }

  const result = await pool.query<{ session_token_hash: string }>(
    `
      SELECT session_token_hash
      FROM phone_otps
      WHERE mobile_number = $1
        AND used_at IS NOT NULL
        AND session_token_hash IS NOT NULL
        AND expires_at >= NOW()
      ORDER BY used_at DESC
      LIMIT 1
    `,
    [phone]
  );

  const otpSession = result.rows[0];
  if (!otpSession) {
    return false;
  }

  const incomingHash = hashSessionToken(sessionToken);
  return timingSafeEqualHex(incomingHash, otpSession.session_token_hash);
}
