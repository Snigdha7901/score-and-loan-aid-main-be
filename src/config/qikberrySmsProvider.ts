import { getEnvValue } from './env';

export const otpConfig = {
  defaultOtp: getEnvValue('DEFAULT_OTP'),
  requestCooldownSeconds: Number(getEnvValue('OTP_REQUEST_COOLDOWN_SECONDS') || 30),
  maxRequestsPerHour: Number(getEnvValue('OTP_MAX_REQUESTS_PER_HOUR') || 5),
  maxFailedVerifyAttempts: Number(getEnvValue('OTP_MAX_FAILED_VERIFY_ATTEMPTS') || 5),
  sessionTtlSeconds: Number(getEnvValue('OTP_SESSION_TTL_SECONDS') || 900)
};

export const qikberrySmsConfig = {
  url: getEnvValue('QIKBERRY_SMS_URL') || 'https://rest.qikberry.ai/v1/sms/messages',
  token: getEnvValue('QIKBERRY_SMS_TOKEN'),
  sender: getEnvValue('QIKBERRY_SMS_SENDER'),
  service: getEnvValue('QIKBERRY_SMS_SERVICE') || 'SI',
  templateId: getEnvValue('QIKBERRY_SMS_TEMPLATE_ID'),
  message:
    getEnvValue('QIKBERRY_SMS_MESSAGE') ||
    'Your one time password - OTP is {{1}} to sign in to your account'
};

export function isQikberrySmsConfigured(): boolean {
  return Boolean(qikberrySmsConfig.token && qikberrySmsConfig.sender && qikberrySmsConfig.templateId);
}
