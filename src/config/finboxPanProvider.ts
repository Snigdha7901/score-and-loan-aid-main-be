import { getEnvValue } from './env';

const DEFAULT_ENDPOINT = 'https://gateway.finnbox.in/octopus/service/invoke';
const DEFAULT_CONSENT_TEXT =
  'We confirm obtaining valid customer consent to access/process PAN details for KYC verification.';

export const finboxPanConfig = {
  endpoint: getEnvValue('FINBOX_PAN_ENDPOINT') || DEFAULT_ENDPOINT,
  clientId: getEnvValue('FINBOX_PAN_CLIENT_ID'),
  serviceId: getEnvValue('FINBOX_PAN_SERVICE_ID'),
  consentText: getEnvValue('FINBOX_PAN_CONSENT_TEXT') || DEFAULT_CONSENT_TEXT,
  vendorSwitchEnabled: getEnvValue('FINBOX_PAN_VENDOR_SWITCH_ENABLED') === 'true'
};

export function assertFinboxPanConfigured(): void {
  if (!finboxPanConfig.clientId || !finboxPanConfig.serviceId) {
    throw new Error('FINBOX_PAN_CLIENT_ID and FINBOX_PAN_SERVICE_ID must be configured');
  }
}
