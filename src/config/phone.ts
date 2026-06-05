export const DEFAULT_COUNTRY_CODE = '+91';

export function formatPhoneWithCountryCode(phone: string): string {
  return `${DEFAULT_COUNTRY_CODE}${phone}`;
}
