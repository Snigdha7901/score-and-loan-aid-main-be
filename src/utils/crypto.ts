import crypto from 'crypto';

const OTP_SALT = process.env.OTP_SALT || 'local-dev-otp-salt';
const PAN_ENCRYPTION_KEY = process.env.PAN_ENCRYPTION_KEY || 'dev-only-pan-encryption-key-change-me-32';
const SESSION_TOKEN_BYTES = 32;

function normalizeKey(input: string): Buffer {
  return crypto.createHash('sha256').update(input).digest();
}

export function hashOtp(mobileNumber: string, otp: string): string {
  const hmac = crypto.createHmac('sha256', OTP_SALT);
  hmac.update(`${mobileNumber}:${otp}`);
  return hmac.digest('hex');
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'hex');
  const bBuf = Buffer.from(b, 'hex');
  if (aBuf.length !== bBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function generateOtp(): string {
  return String(crypto.randomInt(100000, 999999));
}

export function generateSessionToken(): string {
  return crypto.randomBytes(SESSION_TOKEN_BYTES).toString('hex');
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function encryptPan(pan: string): string {
  const key = normalizeKey(PAN_ENCRYPTION_KEY);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(pan, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}.${tag.toString('hex')}.${encrypted.toString('hex')}`;
}

export function decryptPan(payload: string): string {
  const [ivHex, tagHex, encryptedHex] = payload.split('.');
  if (!ivHex || !tagHex || !encryptedHex) {
    throw new Error('Invalid encrypted PAN payload');
  }

  const key = normalizeKey(PAN_ENCRYPTION_KEY);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, 'hex')),
    decipher.final()
  ]);
  return decrypted.toString('utf8');
}

export function maskPan(pan: string): string {
  const cleaned = pan.toUpperCase().trim();
  if (cleaned.length <= 4) {
    return cleaned;
  }
  return `${cleaned.slice(0, 2)}******${cleaned.slice(-2)}`;
}
