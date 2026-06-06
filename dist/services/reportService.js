"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveExperianReport = saveExperianReport;
const crypto_1 = require("crypto");
const db_1 = __importDefault(require("../config/db"));
const onboardingService_1 = require("./onboardingService");
function normalizeOptionalString(value) {
    const normalized = String(value || '').trim();
    return normalized || null;
}
function normalizeVarchar(value, maxLength) {
    const normalized = normalizeOptionalString(value);
    return normalized ? normalized.slice(0, maxLength) : null;
}
function normalizeInteger(value) {
    if (value === null || value === undefined || value === '') {
        return null;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.round(parsed) : null;
}
function normalizeExperianDate(value) {
    const normalized = normalizeOptionalString(value);
    if (!normalized || !/^\d{8}$/.test(normalized)) {
        return null;
    }
    const year = normalized.slice(0, 4);
    const month = normalized.slice(4, 6);
    const day = normalized.slice(6, 8);
    return `${year}-${month}-${day}`;
}
function getSubscriberProfile(response) {
    const applicationDetails = response.data.credit_report.Current_Application.Current_Application_Details;
    const applicantDetails = applicationDetails.Current_Applicant_Details;
    const addressDetails = applicationDetails.Current_Applicant_Address_Details;
    const addressParts = [
        addressDetails.FlatNoPlotNoHouseNo,
        addressDetails.BldgNoSocietyName,
        addressDetails.RoadNoNameAreaLocality,
        addressDetails.Landmark
    ]
        .map(normalizeOptionalString)
        .filter((part) => Boolean(part));
    return {
        gender: normalizeOptionalString(applicantDetails.Gender_Code) || undefined,
        city: normalizeOptionalString(addressDetails.City) || undefined,
        address: addressParts.length ? addressParts.join(', ') : undefined
    };
}
function getAccountDetailRow(account, fallbackName) {
    return {
        name: normalizeVarchar(account.Subscriber_Name, 100) || fallbackName,
        emi: normalizeInteger(account.Scheduled_Monthly_Payment_Amount),
        dueDate: null,
        status: normalizeVarchar(account.Account_Status, 20),
        totalAmount: normalizeInteger(account.Highest_Credit_or_Original_Loan_Amount || account.Credit_Limit_Amount),
        remaining: normalizeInteger(account.Current_Balance),
        tenure: normalizeVarchar(account.Repayment_Tenure || account.Terms_Duration, 50),
        startDate: normalizeExperianDate(account.Open_Date),
        closedDate: normalizeExperianDate(account.Date_Closed)
    };
}
async function insertAccountDetailRows(client, subscriberId, tableName, rows) {
    for (const row of rows) {
        await client.query(`
        INSERT INTO ${tableName} (
          subscriber_id,
          name,
          emi,
          due_date,
          status,
          total_amount,
          remaining,
          tenure,
          start_date,
          closed_date
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      `, [
            subscriberId,
            row.name,
            row.emi,
            row.dueDate,
            row.status,
            row.totalAmount,
            row.remaining,
            row.tenure,
            row.startDate,
            row.closedDate
        ]);
    }
}
async function refreshAccountDetailRows(client, subscriberId, response) {
    const accounts = response.data.credit_report.CAIS_Account.CAIS_Account_DETAILS || [];
    const creditCardRows = [];
    const loanRows = [];
    for (const account of accounts) {
        if (account.Account_Type === 10) {
            creditCardRows.push(getAccountDetailRow(account, 'Credit Card'));
        }
        else {
            loanRows.push(getAccountDetailRow(account, 'Loan'));
        }
    }
    await client.query('DELETE FROM loan_details WHERE subscriber_id = $1', [subscriberId]);
    await client.query('DELETE FROM credit_card_emi_details WHERE subscriber_id = $1', [subscriberId]);
    await insertAccountDetailRows(client, subscriberId, 'loan_details', loanRows);
    await insertAccountDetailRows(client, subscriberId, 'credit_card_emi_details', creditCardRows);
}
async function getSubscriberForUser(userId, profile = {}) {
    const result = await db_1.default.query(`
      UPDATE subscribers
      SET
        gender = COALESCE(incoming.gender, subscribers.gender),
        city = COALESCE(incoming.city, subscribers.city),
        address = COALESCE(incoming.address, subscribers.address)
      FROM (
        SELECT
          $2::VARCHAR(10) AS gender,
          $3::VARCHAR(100) AS city,
          $4::TEXT AS address
      ) AS incoming
      WHERE subscribers.id = $1
      RETURNING id, subscriber_id, subscription_status, last_payment, gender, city, address, created_at
    `, [
        userId,
        profile.gender || null,
        profile.city || null,
        profile.address || null
    ]);
    if (!result.rows[0]) {
        throw new Error('Subscriber not found. Complete payment before saving report.');
    }
    return result.rows[0];
}
async function saveExperianReport(payload, response) {
    const user = await (0, onboardingService_1.upsertUserByPhone)({
        phone: payload.mobile,
        name: payload.name,
        pan: payload.pan
    });
    const subscriber = await getSubscriberForUser(user.id, getSubscriberProfile(response));
    const reportId = (0, crypto_1.randomUUID)();
    const client = await db_1.default.connect();
    try {
        await client.query('BEGIN');
        await client.query(`
        INSERT INTO credit_reports (
          id,
          user_id,
          subscriber_id,
          client_id,
          credit_score,
          report_data
        )
        VALUES ($1, $2, $3, $4, $5, $6::jsonb)
      `, [
            reportId,
            user.id,
            subscriber.subscriber_id,
            response.data.client_id || null,
            response.data.credit_score || null,
            JSON.stringify(response.data)
        ]);
        await refreshAccountDetailRows(client, subscriber.subscriber_id, response);
        await client.query('COMMIT');
    }
    catch (err) {
        await client.query('ROLLBACK');
        throw err;
    }
    finally {
        client.release();
    }
    return {
        userId: user.id,
        subscriberId: subscriber.subscriber_id,
        reportId
    };
}
