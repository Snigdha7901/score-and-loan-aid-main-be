import axios from 'axios';
import { randomInt, randomUUID } from 'crypto';
import pool from '../config/db';
import { isProduction } from '../config/env';
import { formatPhoneWithCountryCode } from '../config/phone';
import {
  isQikberrySmsConfigured,
  otpConfig,
  qikberrySmsConfig
} from '../config/qikberrySmsProvider';
import { getRedisClient } from '../config/redis';
import { assertFinboxPanConfigured, finboxPanConfig } from '../config/finboxPanProvider';
import {
  generateSessionToken,
  hashOtp,
  hashSessionToken,
  timingSafeEqualHex
} from '../utils/crypto';
import { validateOtp } from '../utils/validators';

const OTP_REDIS_TTL_SECONDS = 10 * 60;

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
  return normalizePhoneNumber(phone) !== null;
}

export function normalizePhoneNumber(phone: string): string | null {
  const trimmedPhone = String(phone || '').trim();
  const localPhone = trimmedPhone.startsWith('+91') ? trimmedPhone.slice(3) : trimmedPhone;

  return /^\d{10}$/.test(localPhone) ? localPhone : null;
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
  const phone = String(payload.phone || '').trim();

  return {
    phone: normalizePhoneNumber(phone) || phone,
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

export type RequestOtpResult = {
  phone: string;
  expiresAt: string;
  devOtp?: string;
};

export type VerifyOtpResult = {
  phone: string;
  sessionToken: string;
  failedAttempt: number;
  isBlocked: boolean;
};

export type VerifyPanResult = {
  pan: string;
  isVerified: boolean;
  status?: number;
  statusDescription?: string;
  registeredName?: string;
};

type FinboxPanResponse = {
  api_category?: string;
  api_name?: string;
  billable?: boolean;
  txn_id?: string;
  message?: string;
  status?: number;
  result?: {
    pan?: string;
    first_name?: string;
    middle_name?: string;
    last_name?: string;
    full_name?: string;
    gender?: string;
    dob?: string;
    aadhaar?: string;
    category?: string;
  };
  datetime?: string;
};

export class OtpThrottleError extends Error {
  constructor(
    message: string,
    public readonly retryAfterSeconds?: number
  ) {
    super(message);
    this.name = 'OtpThrottleError';
  }
}

export class OtpVerificationError extends Error {
  constructor(
    message: string,
    public readonly failedAttempt: number,
    public readonly isBlocked: boolean
  ) {
    super(message);
    this.name = 'OtpVerificationError';
  }
}

export class PanVerificationError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 502
  ) {
    super(message);
    this.name = 'PanVerificationError';
  }
}

type QikberrySmsResponse = {
  message: string;
  data: Array<{
    message_id: string;
    mobile: string;
    message: string;
  }>;
};

type AxiosLikeError = Error & {
  response?: {
    status?: number;
    data?: unknown;
  };
  request?: unknown;
};

function maskPhone(phone: string): string {
  return phone.length > 4 ? `${phone.slice(0, 3)}***${phone.slice(-2)}` : phone;
}

function buildOtpSmsMessage(otp: string): string {
  return qikberrySmsConfig.message.replace('{{1}}', otp);
}

async function sendOtpSms(phone: string, otp: string): Promise<void> {
  if (!isQikberrySmsConfigured()) {
    if (isProduction()) {
      throw new Error('SMS service is not configured.');
    }

    console.log(`[dev-otp] ${phone}: ${otp}`);
    return;
  }

  try {
    const recipientPhone = formatPhoneWithCountryCode(phone);
    const response = await axios.post<QikberrySmsResponse>(
      qikberrySmsConfig.url,
      {
        to: recipientPhone,
        sender: qikberrySmsConfig.sender,
        service: qikberrySmsConfig.service,
        template_id: qikberrySmsConfig.templateId,
        message: buildOtpSmsMessage(otp)
      },
      {
        headers: {
          Authorization: `Bearer ${qikberrySmsConfig.token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const messageId = response.data.data?.[0]?.message_id;
    console.log(
      `[qikberry-sms] accepted sender=${qikberrySmsConfig.sender} to=${maskPhone(recipientPhone)} messageId=${messageId || 'n/a'}`
    );
  } catch (err) {
    if (err instanceof Error) {
      const axiosError = err as AxiosLikeError;
      const status = axiosError.response?.status;
      const responseData = axiosError.response?.data;
      const details =
        typeof responseData === 'string' ? responseData : JSON.stringify(responseData || err.message);

      throw new Error(`Failed to send OTP SMS${status ? ` (${status})` : ''}: ${details}`);
    }

    throw err;
  }
}

function generateOtp(): string {
  return otpConfig.defaultOtp || String(randomInt(100000, 1000000));
}

function getOtpKey(phone: string): string {
  return `otp:${phone}`;
}

function getOtpCooldownKey(phone: string): string {
  return `otp:cooldown:${phone}`;
}

function getOtpHourlyKey(phone: string): string {
  return `otp:hourly:${phone}`;
}

function getOtpSessionKey(phone: string): string {
  return `otp:session:${phone}`;
}

function getOtpFailedAttemptKey(phone: string): string {
  return `otp:failed-attempts:${phone}`;
}

function getOtpBlockedKey(phone: string): string {
  return `otp:blocked:${phone}`;
}

async function assertCanRequestOtp(phone: string): Promise<void> {
  const redis = await getRedisClient();
  const isBlocked = await redis.get(getOtpBlockedKey(phone));

  if (isBlocked) {
    const blockTtl = await redis.ttl(getOtpBlockedKey(phone));

    throw new OtpThrottleError(
      'Phone number is blocked due to too many failed OTP attempts.',
      blockTtl > 0 ? blockTtl : undefined
    );
  }

  const cooldownTtl = await redis.ttl(getOtpCooldownKey(phone));

  if (cooldownTtl > 0) {
    throw new OtpThrottleError(
      `Please wait ${cooldownTtl} seconds before requesting another OTP.`,
      cooldownTtl
    );
  }

  const hourlyKey = getOtpHourlyKey(phone);
  const requestsLastHour = Number((await redis.get(hourlyKey)) || 0);

  if (requestsLastHour >= otpConfig.maxRequestsPerHour) {
    throw new OtpThrottleError('Too many OTP requests. Please try again after some time.');
  }
}

export async function requestPhoneOtp(phone: string): Promise<RequestOtpResult> {
  const normalizedPhone = normalizePhoneNumber(phone);

  if (!normalizedPhone) {
    throw new Error('Invalid phone number format.');
  }

  await assertCanRequestOtp(normalizedPhone);

  const otp = generateOtp();
  const otpHash = hashOtp(normalizedPhone, otp);
  const redis = await getRedisClient();
  const expiresAt = new Date(Date.now() + OTP_REDIS_TTL_SECONDS * 1000).toISOString();
  const hourlyKey = getOtpHourlyKey(normalizedPhone);
  const requestsLastHour = await redis.incr(hourlyKey);

  if (requestsLastHour === 1) {
    await redis.expire(hourlyKey, 60 * 60);
  }

  await redis.set(getOtpKey(normalizedPhone), otpHash, {
    EX: OTP_REDIS_TTL_SECONDS
  });
  await redis.del(getOtpFailedAttemptKey(normalizedPhone));
  await redis.set(getOtpCooldownKey(normalizedPhone), '1', {
    EX: otpConfig.requestCooldownSeconds
  });

  await sendOtpSms(normalizedPhone, otp);

  return {
    phone: normalizedPhone,
    expiresAt,
    devOtp: isProduction() ? undefined : otp
  };
}

export async function verifyPhoneOtp(phone: string, otp: string): Promise<VerifyOtpResult> {
  const normalizedPhone = normalizePhoneNumber(phone);

  if (!normalizedPhone) {
    throw new Error('Invalid phone number format.');
  }

  if (!validateOtp(otp)) {
    console.log(`Invalid OTP format for phone ${phone}: ${otp}`);
    throw new Error('Invalid OTP format.');
  }

  const redis = await getRedisClient();
  const blockedKey = getOtpBlockedKey(normalizedPhone);
  const isAlreadyBlocked = await redis.get(blockedKey);

  if (isAlreadyBlocked) {
    throw new OtpVerificationError(
      'Phone number is blocked due to too many failed OTP attempts.',
      otpConfig.maxFailedVerifyAttempts,
      true
    );
  }

  const otpHash = await redis.get(getOtpKey(normalizedPhone));

  if (!otpHash) {
    throw new Error('OTP expired or not found.');
  }

  const incomingHash = hashOtp(normalizedPhone, otp);
  if (!timingSafeEqualHex(incomingHash, otpHash)) {
    const failedAttemptKey = getOtpFailedAttemptKey(normalizedPhone);
    const failedAttempt = await redis.incr(failedAttemptKey);

    if (failedAttempt === 1) {
      await redis.expire(failedAttemptKey, OTP_REDIS_TTL_SECONDS);
    }

    const isBlocked = failedAttempt >= otpConfig.maxFailedVerifyAttempts;

    if (isBlocked) {
      await redis.set(blockedKey, '1', {
        EX: OTP_REDIS_TTL_SECONDS
      });
      await redis.del(getOtpKey(normalizedPhone));
    }

    throw new OtpVerificationError('Invalid OTP.', failedAttempt, isBlocked);
  }

  const sessionToken = generateSessionToken();
  const sessionTokenHash = hashSessionToken(sessionToken);

  await redis.del(getOtpKey(normalizedPhone));
  await redis.del(getOtpFailedAttemptKey(normalizedPhone));
  await redis.del(blockedKey);
  await redis.set(getOtpSessionKey(normalizedPhone), sessionTokenHash, {
    EX: otpConfig.sessionTtlSeconds
  });

  return {
    phone: normalizedPhone,
    sessionToken,
    failedAttempt: 0,
    isBlocked: false
  };
}

export async function verifyOtpSessionToken(phone: string, sessionToken: string): Promise<boolean> {
  const normalizedPhone = normalizePhoneNumber(phone);

  if (!normalizedPhone || !sessionToken) {
    return false;
  }

  const redis = await getRedisClient();
  const sessionTokenHash = await redis.get(getOtpSessionKey(normalizedPhone));

  if (!sessionTokenHash) {
    return false;
  }

  const incomingHash = hashSessionToken(sessionToken);
  return timingSafeEqualHex(incomingHash, sessionTokenHash);
}

export async function verifyPan(pan: string): Promise<VerifyPanResult> {
  const normalizedPan = String(pan || '').trim().toUpperCase();
  assertFinboxPanConfigured();

  try {
    const { data } = await axios.post<FinboxPanResponse>(
      finboxPanConfig.endpoint,
      {
        serviceID: finboxPanConfig.serviceId,
        data: {
          pan: normalizedPan,
          consent: 'Y',
          consent_text: finboxPanConfig.consentText
        },
        requestID: randomUUID(),
        vendorSwitch: {
          enabled: finboxPanConfig.vendorSwitchEnabled
        }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          clientId: finboxPanConfig.clientId
        },
        timeout: 20000
      }
    );

    if (data.status === 1) {
      return {
        pan: data.result?.pan || normalizedPan,
        isVerified: true,
        status: data.status,
        statusDescription: data.message,
        registeredName: data.result?.full_name
      };
    }

    if (data.status === 2 || data.status === 3) {
      return {
        pan: normalizedPan,
        isVerified: false,
        status: data.status,
        statusDescription: data.message || (data.status === 3 ? 'Inactive PAN' : 'Invalid PAN')
      };
    }

    throw new PanVerificationError(
      `PAN verification failed${data.status ? ` (${data.status})` : ''}: ${data.message || 'Unexpected response'}`
    );
  } catch (err) {
    const axiosError = err as AxiosLikeError;

    if (axiosError.response || axiosError.request) {
      const details =
        typeof axiosError.response?.data === 'string'
          ? axiosError.response.data
          : JSON.stringify(axiosError.response?.data || axiosError.message);

      throw new PanVerificationError(
        `PAN verification request failed${axiosError.response?.status ? ` (${axiosError.response.status})` : ''}: ${details}`
      );
    }

    throw new PanVerificationError(
      `PAN verification request failed: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}
