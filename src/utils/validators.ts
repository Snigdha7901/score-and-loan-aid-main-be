export function validateMobileNumber(phone: string): boolean {
  return /^\d{10}$/.test(phone);
}

export function validateOtp(otp: string): boolean {
  return /^\d{6}$/.test(otp);
}

export function normalizeConsentType(type: string): string {
  const normalized = String(type || '').trim().toLowerCase();
  if (!['bureau_pull', 'lender_sharing', 'marketing'].includes(normalized)) {
    throw new Error('Invalid consent type');
  }
  return normalized;
}
