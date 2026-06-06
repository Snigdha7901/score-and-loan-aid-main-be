"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.finboxPanConfig = void 0;
exports.assertFinboxPanConfigured = assertFinboxPanConfigured;
const env_1 = require("./env");
const DEFAULT_ENDPOINT = 'https://gateway.finnbox.in/octopus/service/invoke';
const DEFAULT_CONSENT_TEXT = 'We confirm obtaining valid customer consent to access/process PAN details for KYC verification.';
exports.finboxPanConfig = {
    endpoint: (0, env_1.getEnvValue)('FINBOX_PAN_ENDPOINT') || DEFAULT_ENDPOINT,
    clientId: (0, env_1.getEnvValue)('FINBOX_PAN_CLIENT_ID'),
    serviceId: (0, env_1.getEnvValue)('FINBOX_PAN_SERVICE_ID'),
    consentText: (0, env_1.getEnvValue)('FINBOX_PAN_CONSENT_TEXT') || DEFAULT_CONSENT_TEXT,
    vendorSwitchEnabled: (0, env_1.getEnvValue)('FINBOX_PAN_VENDOR_SWITCH_ENABLED') === 'true'
};
function assertFinboxPanConfigured() {
    if (!exports.finboxPanConfig.clientId || !exports.finboxPanConfig.serviceId) {
        throw new Error('FINBOX_PAN_CLIENT_ID and FINBOX_PAN_SERVICE_ID must be configured');
    }
}
