"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processExperianRequest = void 0;
const experianService_1 = require("../services/experianService");
const reportService_1 = require("../services/reportService");
const processExperianRequest = async (req, res) => {
    try {
        const payload = (0, experianService_1.buildExperianRequestPayload)(req.body);
        if (!payload.name || !payload.mobile || !payload.pan) {
            return res.status(400).json({
                error: 'name, mobile and pan are required'
            });
        }
        if (payload.consent !== 'Y') {
            return res.status(400).json({
                error: 'consent must be Y'
            });
        }
        const json = await (0, experianService_1.getExperianResponse)(payload);
        await (0, reportService_1.saveExperianReport)(payload, json);
        return res.json(json);
    }
    catch (err) {
        return res.status(500).json({
            error: 'Failed to process Experian request',
            details: err instanceof Error ? err.message : err
        });
    }
};
exports.processExperianRequest = processExperianRequest;
