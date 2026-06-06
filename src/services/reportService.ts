import { randomUUID } from 'crypto';
import type { PoolClient } from 'pg';
import pool from '../config/db';
import {
  SurepassExperianAccountDetail,
  SurepassExperianPayload,
  SurepassExperianResponse
} from './experianService';
import { SubscriberRecord } from './paymentService';
import { upsertUserByPhone } from './onboardingService';

type SubscriberProfile = {
  gender?: string;
  city?: string;
  address?: string;
};

type AccountDetailRow = {
  name: string;
  emi: number | null;
  dueDate: string | null;
  status: string | null;
  totalAmount: number | null;
  remaining: number | null;
  tenure: string | null;
  startDate: string | null;
  closedDate: string | null;
};

function normalizeOptionalString(value: unknown): string | null {
  const normalized = String(value || '').trim();
  return normalized || null;
}

function normalizeVarchar(value: unknown, maxLength: number): string | null {
  const normalized = normalizeOptionalString(value);
  return normalized ? normalized.slice(0, maxLength) : null;
}

function normalizeInteger(value: unknown): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

function normalizeExperianDate(value: unknown): string | null {
  const normalized = normalizeOptionalString(value);

  if (!normalized || !/^\d{8}$/.test(normalized)) {
    return null;
  }

  const year = normalized.slice(0, 4);
  const month = normalized.slice(4, 6);
  const day = normalized.slice(6, 8);
  return `${year}-${month}-${day}`;
}

function getSubscriberProfile(response: SurepassExperianResponse): SubscriberProfile {
  const applicationDetails =
    response.data.credit_report.Current_Application.Current_Application_Details;
  const applicantDetails = applicationDetails.Current_Applicant_Details;
  const addressDetails = applicationDetails.Current_Applicant_Address_Details;
  const addressParts = [
    addressDetails.FlatNoPlotNoHouseNo,
    addressDetails.BldgNoSocietyName,
    addressDetails.RoadNoNameAreaLocality,
    addressDetails.Landmark
  ]
    .map(normalizeOptionalString)
    .filter((part): part is string => Boolean(part));

  return {
    gender: normalizeOptionalString(applicantDetails.Gender_Code) || undefined,
    city: normalizeOptionalString(addressDetails.City) || undefined,
    address: addressParts.length ? addressParts.join(', ') : undefined
  };
}

function getAccountDetailRow(
  account: SurepassExperianAccountDetail,
  fallbackName: string
): AccountDetailRow {
  return {
    name: normalizeVarchar(account.Subscriber_Name, 100) || fallbackName,
    emi: normalizeInteger(account.Scheduled_Monthly_Payment_Amount),
    dueDate: null,
    status: normalizeVarchar(account.Account_Status, 20),
    totalAmount: normalizeInteger(
      account.Highest_Credit_or_Original_Loan_Amount || account.Credit_Limit_Amount
    ),
    remaining: normalizeInteger(account.Current_Balance),
    tenure: normalizeVarchar(account.Repayment_Tenure || account.Terms_Duration, 50),
    startDate: normalizeExperianDate(account.Open_Date),
    closedDate: normalizeExperianDate(account.Date_Closed)
  };
}

async function insertAccountDetailRows(
  client: PoolClient,
  subscriberId: number,
  tableName: 'loan_details' | 'credit_card_emi_details',
  rows: AccountDetailRow[]
): Promise<void> {
  for (const row of rows) {
    await client.query(
      `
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
      `,
      [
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
      ]
    );
  }
}

async function refreshAccountDetailRows(
  client: PoolClient,
  subscriberId: number,
  response: SurepassExperianResponse
): Promise<void> {
  const accounts = response.data.credit_report.CAIS_Account.CAIS_Account_DETAILS || [];
  const creditCardRows: AccountDetailRow[] = [];
  const loanRows: AccountDetailRow[] = [];

  for (const account of accounts) {
    if (account.Account_Type === 10) {
      creditCardRows.push(getAccountDetailRow(account, 'Credit Card'));
    } else {
      loanRows.push(getAccountDetailRow(account, 'Loan'));
    }
  }

  await client.query('DELETE FROM loan_details WHERE subscriber_id = $1', [subscriberId]);
  await client.query('DELETE FROM credit_card_emi_details WHERE subscriber_id = $1', [subscriberId]);
  await insertAccountDetailRows(client, subscriberId, 'loan_details', loanRows);
  await insertAccountDetailRows(client, subscriberId, 'credit_card_emi_details', creditCardRows);
}

async function getSubscriberForUser(
  userId: string,
  profile: SubscriberProfile = {}
): Promise<SubscriberRecord> {
  const result = await pool.query<SubscriberRecord>(
    `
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
    `,
    [
      userId,
      profile.gender || null,
      profile.city || null,
      profile.address || null
    ]
  );

  if (!result.rows[0]) {
    throw new Error('Subscriber not found. Complete payment before saving report.');
  }

  return result.rows[0];
}

export async function saveExperianReport(
  payload: SurepassExperianPayload,
  response: SurepassExperianResponse
): Promise<{ userId: string; subscriberId: number; reportId: string }> {
  const user = await upsertUserByPhone({
    phone: payload.mobile,
    name: payload.name,
    pan: payload.pan
  });
  const subscriber = await getSubscriberForUser(user.id, getSubscriberProfile(response));
  const reportId = randomUUID();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await client.query(
      `
        INSERT INTO credit_reports (
          id,
          user_id,
          subscriber_id,
          client_id,
          credit_score,
          report_data
        )
        VALUES ($1, $2, $3, $4, $5, $6::jsonb)
      `,
      [
        reportId,
        user.id,
        subscriber.subscriber_id,
        response.data.client_id || null,
        response.data.credit_score || null,
        JSON.stringify(response.data)
      ]
    );

    await refreshAccountDetailRows(client, subscriber.subscriber_id, response);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return {
    userId: user.id,
    subscriberId: subscriber.subscriber_id,
    reportId
  };
}
