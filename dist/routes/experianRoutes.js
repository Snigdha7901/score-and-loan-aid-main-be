"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const experianController_1 = require("../controllers/experianController");
const router = (0, express_1.Router)();
router.post('/experian', experianController_1.processExperianRequest);
exports.default = router;
