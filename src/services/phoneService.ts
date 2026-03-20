export function validatePhoneNumber(phone: string): boolean {
  // Simple regex for 10 digit phone numbers
  return /^\d{10}$/.test(phone);
}
