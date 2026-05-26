"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getReportDataFromDB = getReportDataFromDB;
const db_1 = __importDefault(require("../config/db"));
async function getReportDataFromDB(userId) {
    const result = await db_1.default.query(`
      SELECT report_data
      FROM credit_reports
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 1
    `, [userId]);
    return result.rows[0]?.report_data || null;
}
