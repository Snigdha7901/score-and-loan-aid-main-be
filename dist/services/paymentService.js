"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeMockPaymentPayload = normalizeMockPaymentPayload;
exports.createDefaultSubscriberAfterPayment = createDefaultSubscriberAfterPayment;
exports.findSubscriberByUserId = findSubscriberByUserId;
const db_1 = __importDefault(require("../config/db"));
const onboardingService_1 = require("./onboardingService");
function normalizeMockPaymentPayload(payload) {
    return {
        userId: String(payload.userId || '').trim() || undefined,
        phone: String(payload.phone || '').trim() || undefined,
        name: String(payload.name || '').trim() || undefined,
        pan: String(payload.pan || '').trim().toUpperCase() || undefined,
        dob: String(payload.dob || '').trim() || undefined
    };
}
async function resolvePaymentUserId(payload) {
    if (payload.userId) {
        return payload.userId;
    }
    if (!payload.phone) {
        throw new Error('userId or phone is required');
    }
    const userPayload = {
        phone: payload.phone,
        name: payload.name,
        pan: payload.pan,
        dob: payload.dob
    };
    const user = await (0, onboardingService_1.upsertUserByPhone)(userPayload);
    return user.id;
}
async function createDefaultSubscriberAfterPayment(payload) {
    const userId = await resolvePaymentUserId(payload);
    const result = await db_1.default.query(`
      INSERT INTO subscribers (id, subscription_status, last_payment)
      VALUES ($1, 'active', NOW())
      ON CONFLICT (id) DO UPDATE
      SET
        subscription_status = 'active',
        last_payment = NOW()
      RETURNING id, subscriber_id, subscription_status, last_payment, gender, city, address, created_at
    `, [userId]);
    return result.rows[0];
}
async function findSubscriberByUserId(userId) {
    const result = await db_1.default.query(`
      SELECT id, subscriber_id, subscription_status, last_payment, gender, city, address, created_at
      FROM subscribers
      WHERE id = $1
      LIMIT 1
    `, [userId]);
    return result.rows[0] || null;
}
