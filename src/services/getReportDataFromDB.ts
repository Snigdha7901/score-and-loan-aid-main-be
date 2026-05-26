import pool from '../config/db';
import { SurepassExperianResponse } from './experianService';

export async function getReportDataFromDB(userId: string): Promise<SurepassExperianResponse['data'] | null> {
  const result = await pool.query<{ report_data: SurepassExperianResponse['data'] }>(
    `
      SELECT report_data
      FROM credit_reports
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 1
    `,
    [userId]
  );

  return result.rows[0]?.report_data || null;
}
