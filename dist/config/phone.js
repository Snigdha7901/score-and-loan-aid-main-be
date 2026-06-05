"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_COUNTRY_CODE = void 0;
exports.formatPhoneWithCountryCode = formatPhoneWithCountryCode;
exports.DEFAULT_COUNTRY_CODE = '+91';
function formatPhoneWithCountryCode(phone) {
    return `${exports.DEFAULT_COUNTRY_CODE}${phone}`;
}
