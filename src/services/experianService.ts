import axios from 'axios';
import fs from 'fs';
import path from 'path';

export type SurepassExperianPayload = {
  name: string;
  consent: 'Y' | 'N';
  mobile: string;
  pan: string;
};

type SurepassPrimitive = string | number | null;

export type SurepassExperianAccountHistory = {
  Year: number;
  Month: number;
  Days_Past_Due: number | string;
  Asset_Classification: string;
};

export type SurepassExperianHolderDetails = {
  Surname_Non_Normalized: string;
  First_Name_Non_Normalized: string;
  Middle_Name_1_Non_Normalized: string;
  Middle_Name_2_Non_Normalized: string;
  Middle_Name_3_Non_Normalized: string;
  Alias: string;
  Gender_Code: number;
  Income_TAX_PAN: string;
  Date_of_birth: number;
};

export type SurepassExperianHolderAddress = {
  First_Line_Of_Address_non_normalized: SurepassPrimitive;
  Second_Line_Of_Address_non_normalized: SurepassPrimitive;
  Third_Line_Of_Address_non_normalized: SurepassPrimitive;
  City_non_normalized: SurepassPrimitive;
  Fifth_Line_Of_Address_non_normalized: SurepassPrimitive;
  State_non_normalized: number;
  ZIP_Postal_Code_non_normalized: number;
  CountryCode_non_normalized: string;
  Address_indicator_non_normalized: SurepassPrimitive;
  Residence_code_non_normalized: SurepassPrimitive;
};

export type SurepassExperianHolderPhone = {
  Telephone_Number: SurepassPrimitive;
  Telephone_Type: SurepassPrimitive;
  Telephone_Extension: SurepassPrimitive;
  Mobile_Telephone_Number: SurepassPrimitive;
  FaxNumber: SurepassPrimitive;
  EMailId: SurepassPrimitive;
};

export type SurepassExperianHolderId = {
  Income_TAX_PAN: string;
  EMailId: SurepassPrimitive;
};

export type SurepassExperianAccountDetail = {
  Identification_Number: string;
  Subscriber_Name: string;
  Account_Number: string;
  Portfolio_Type: string;
  Account_Type: number;
  Open_Date: number;
  Credit_Limit_Amount: SurepassPrimitive;
  Highest_Credit_or_Original_Loan_Amount: SurepassPrimitive;
  Terms_Duration: SurepassPrimitive;
  Terms_Frequency: SurepassPrimitive;
  Scheduled_Monthly_Payment_Amount: SurepassPrimitive;
  Account_Status: SurepassPrimitive;
  Payment_Rating: SurepassPrimitive;
  Payment_History_Profile: SurepassPrimitive;
  Special_Comment: SurepassPrimitive;
  Current_Balance: SurepassPrimitive;
  Amount_Past_Due: SurepassPrimitive;
  Original_Charge_Off_Amount: SurepassPrimitive;
  Date_Reported: SurepassPrimitive;
  Date_of_First_Delinquency: SurepassPrimitive;
  Date_Closed: SurepassPrimitive;
  Date_of_Last_Payment: SurepassPrimitive;
  SuitFiledWillfulDefaultWrittenOffStatus: SurepassPrimitive;
  SuitFiled_WillfulDefault: SurepassPrimitive;
  Written_off_Settled_Status: SurepassPrimitive;
  Value_of_Credits_Last_Month: SurepassPrimitive;
  Occupation_Code: SurepassPrimitive;
  Settlement_Amount: SurepassPrimitive;
  Value_of_Collateral: SurepassPrimitive;
  Type_of_Collateral: SurepassPrimitive;
  Written_Off_Amt_Total: SurepassPrimitive;
  Written_Off_Amt_Principal: SurepassPrimitive;
  Rate_of_Interest: SurepassPrimitive;
  Repayment_Tenure: SurepassPrimitive;
  Promotional_Rate_Flag: SurepassPrimitive;
  Income: SurepassPrimitive;
  Income_Indicator: SurepassPrimitive;
  Income_Frequency_Indicator: SurepassPrimitive;
  DefaultStatusDate: SurepassPrimitive;
  LitigationStatusDate: SurepassPrimitive;
  WriteOffStatusDate: SurepassPrimitive;
  DateOfAddition: SurepassPrimitive;
  CurrencyCode: string;
  Subscriber_comments: SurepassPrimitive;
  Consumer_comments: SurepassPrimitive;
  AccountHoldertypeCode: number;
  CAIS_Account_History: SurepassExperianAccountHistory[];
  CAIS_Holder_Details: SurepassExperianHolderDetails[];
  CAIS_Holder_Address_Details: SurepassExperianHolderAddress[];
  CAIS_Holder_Phone_Details: SurepassExperianHolderPhone[];
  CAIS_Holder_ID_Details: SurepassExperianHolderId[];
};

export type SurepassExperianCapsApplicationDetail = {
  Subscriber_code: string;
  Subscriber_Name: string;
  Date_of_Request: number;
  ReportTime: number;
  ReportNumber: number;
  Enquiry_Reason: number;
  Finance_Purpose: number;
  Amount_Financed: number;
  Duration_Of_Agreement: number;
};

export type SurepassExperianResponse = {
  data: {
    client_id: string;
    name: string;
    mobile: string;
    pan: string;
    credit_score: string;
    credit_report: {
      CreditProfileHeader: {
        ReportDate: number;
        ReportTime: number;
        Version: string;
        ReportNumber: number;
      };
      Current_Application: {
        Current_Application_Details: {
          Enquiry_Reason: number;
          Finance_Purpose: number;
          Amount_Financed: number;
          Duration_Of_Agreement: number;
          Current_Applicant_Details: {
            Last_Name: string;
            First_Name: string;
            Middle_Name1: string;
            Middle_Name2: string;
            Middle_Name3: string;
            Gender_Code: number;
            IncomeTaxPan: string;
            Date_Of_Birth_Applicant: number;
            Telephone_Number_Applicant_1st: string;
            Telephone_Extension: string;
            Telephone_Type: string;
            MobilePhoneNumber: number;
            EMailId: string;
          };
          Current_Other_Details: {
            Income: number;
            Marital_Status: string;
            Employment_Status: string;
            Time_with_Employer: string;
            Number_of_Major_Credit_Card_Held: string;
          };
          Current_Applicant_Address_Details: {
            FlatNoPlotNoHouseNo: string;
            BldgNoSocietyName: string;
            RoadNoNameAreaLocality: string;
            City: string;
            Landmark: string;
            State: number;
            PINCode: number;
            Country_Code: string;
          };
          Current_Applicant_Additional_AddressDetails: string;
        };
      };
      CAIS_Account: {
        CAIS_Summary: {
          Credit_Account: {
            CreditAccountTotal: number;
            CreditAccountActive: number;
            CreditAccountDefault: number;
            CreditAccountClosed: number;
            CADSuitFiledCurrentBalance: number;
          };
          Total_Outstanding_Balance: {
            Outstanding_Balance_Secured: number;
            Outstanding_Balance_Secured_Percentage: number;
            Outstanding_Balance_UnSecured: number;
            Outstanding_Balance_UnSecured_Percentage: number;
            Outstanding_Balance_All: number;
          };
        };
        CAIS_Account_DETAILS: SurepassExperianAccountDetail[];
      };
      Match_result: {
        Exact_match: 'Y' | 'N';
      };
      TotalCAPS_Summary: {
        TotalCAPSLast7Days: number;
        TotalCAPSLast30Days: number;
        TotalCAPSLast90Days: number;
        TotalCAPSLast180Days: number;
      };
      CAPS: {
        CAPS_Summary: {
          CAPSLast7Days: number;
          CAPSLast30Days: number;
          CAPSLast90Days: number;
          CAPSLast180Days: number;
        };
        CAPS_Application_Details: SurepassExperianCapsApplicationDetail[];
      };
      NonCreditCAPS: {
        NonCreditCAPS_Summary: {
          NonCreditCAPSLast7Days: number;
          NonCreditCAPSLast30Days: number;
          NonCreditCAPSLast90Days: number;
          NonCreditCAPSLast180Days: number;
        };
        CAPS_Application_Details: SurepassExperianCapsApplicationDetail[];
      };
      SCORE: {
        FCIREXScore: number;
        FCIREXScoreConfidLevel: string;
      };
    };
  };
  status_code: number;
  success: boolean;
  message: string;
  message_code: string;
};

let cachedEnv: Record<string, string> | null = null;

function loadEnvFile(): Record<string, string> {
  if (cachedEnv) {
    return cachedEnv;
  }

  const envPath = path.resolve(process.cwd(), '.env');
  const parsed: Record<string, string> = {};

  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');

    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) {
        continue;
      }

      const separatorIndex = line.indexOf('=');
      if (separatorIndex === -1) {
        continue;
      }

      const key = line.slice(0, separatorIndex).trim();
      const value = line.slice(separatorIndex + 1).trim();
      parsed[key] = value;
    }
  }

  cachedEnv = parsed;
  return parsed;
}

function getEnvValue(key: string): string | undefined {
  return process.env[key] || loadEnvFile()[key];
}

function resolveSurepassConfig(): { endpoint: string; token: string } {
  const environment = getEnvValue('NODE_ENV');

  if (environment === 'production') {
    const endpoint = getEnvValue('SUREPASS_EXPERIAN_PROD_ENDPOINT');
    const token = getEnvValue('SUREPASS_EXPERIAN_PROD_TOKEN');

    if (!endpoint || !token) {
      throw new Error(
        'SUREPASS_EXPERIAN_PROD_ENDPOINT and SUREPASS_EXPERIAN_PROD_TOKEN must be configured'
      );
    }

    return {
      endpoint,
      token
    };
  }

  const endpoint = getEnvValue('SUREPASS_EXPERIAN_SANDBOX_ENDPOINT');
  const token = getEnvValue('SUREPASS_EXPERIAN_SANDBOX_TOKEN');

  if (!endpoint || !token) {
    throw new Error(
      'SUREPASS_EXPERIAN_SANDBOX_ENDPOINT and SUREPASS_EXPERIAN_SANDBOX_TOKEN must be configured'
    );
  }

  return {
    endpoint,
    token
  };
}

export function buildExperianRequestPayload(payload: Record<string, unknown>): SurepassExperianPayload {
  return {
    name: String(payload.name || '').trim(),
    consent: String(payload.consent || 'Y').trim().toUpperCase() === 'Y' ? 'Y' : 'N',
    mobile: String(payload.mobile || '').trim(),
    pan: String(payload.pan || '').trim().toUpperCase()
  };
}

export async function getExperianResponse(
  payload: SurepassExperianPayload
): Promise<SurepassExperianResponse> {
  const { endpoint, token } = resolveSurepassConfig();

  try {
    const { data } = await axios.post<SurepassExperianResponse>(endpoint, payload, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      timeout: 20000
    });

    return data;
  } catch (err) {
    const axiosError = err as {
      response?: { status?: number; data?: unknown };
      request?: unknown;
      message?: string;
    } | undefined;

    if (axiosError?.response || axiosError?.request) {
      const status = axiosError.response?.status;
      const details = axiosError.response?.data
        ? JSON.stringify(axiosError.response.data)
        : axiosError.message;
      throw new Error(`Surepass request failed${status ? ` (${status})` : ''}: ${details}`);
    }

    throw new Error(`Surepass request failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}
