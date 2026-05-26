"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.markMockPaymentSuccessful = void 0;
const paymentService_1 = require("../services/paymentService");
const markMockPaymentSuccessful = async (req, res) => {
    try {
        const payload = (0, paymentService_1.normalizeMockPaymentPayload)(req.body);
        const subscriber = await (0, paymentService_1.createDefaultSubscriberAfterPayment)(payload);
        return res.status(201).json({
            message: 'Mock payment successful. Subscriber created.',
            subscriber
        });
    }
    catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to create subscriber';
        const statusCode = message === 'userId or phone is required' ? 400 : 500;
        return res.status(statusCode).json({
            error: 'Failed to process mock payment',
            details: message
        });
    }
};
exports.markMockPaymentSuccessful = markMockPaymentSuccessful;
