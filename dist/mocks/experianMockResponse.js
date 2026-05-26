"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildExperianMockResponse = buildExperianMockResponse;
const sharedHolderDetails = [
    {
        Surname_Non_Normalized: 'Munna Bhaiya SINGH Mirzapur',
        First_Name_Non_Normalized: '',
        Middle_Name_1_Non_Normalized: 'SINGH',
        Middle_Name_2_Non_Normalized: '',
        Middle_Name_3_Non_Normalized: '',
        Alias: '',
        Gender_Code: 1,
        Income_TAX_PAN: 'FPVPR1234Q',
        Date_of_birth: 19971008
    }
];
const sharedHolderAddress = [
    {
        First_Line_Of_Address_non_normalized: 'A 403 RAMNAGRIYA JAGATPURA SKIT COLLEGE',
        Second_Line_Of_Address_non_normalized: 'JAIPUR',
        Third_Line_Of_Address_non_normalized: '',
        City_non_normalized: '',
        Fifth_Line_Of_Address_non_normalized: '',
        State_non_normalized: 8,
        ZIP_Postal_Code_non_normalized: 302017,
        CountryCode_non_normalized: 'IB',
        Address_indicator_non_normalized: 2,
        Residence_code_non_normalized: ''
    }
];
const sharedHolderPhone = [
    {
        Telephone_Number: '',
        Telephone_Type: 1,
        Telephone_Extension: '',
        Mobile_Telephone_Number: 8890858585,
        FaxNumber: '',
        EMailId: 'munnabhaiya@gmail.com'
    }
];
const sharedHolderId = [
    {
        Income_TAX_PAN: 'FPVPR1234Q',
        EMailId: 'munnabhaiya@gmail.com'
    }
];
function buildAccountDetail(overrides) {
    return {
        Identification_Number: 'PVTXXXXXXXX',
        Subscriber_Name: 'XXXXXXXXXX',
        Account_Number: 'XXXXXXXXXXXX0000',
        Portfolio_Type: 'R',
        Account_Type: 10,
        Open_Date: 20240101,
        Credit_Limit_Amount: 10000,
        Highest_Credit_or_Original_Loan_Amount: 10000,
        Terms_Duration: '',
        Terms_Frequency: '',
        Scheduled_Monthly_Payment_Amount: '',
        Account_Status: 11,
        Payment_Rating: 0,
        Payment_History_Profile: '000?????????????????????????????????',
        Special_Comment: '',
        Current_Balance: 0,
        Amount_Past_Due: 0,
        Original_Charge_Off_Amount: '',
        Date_Reported: 20240630,
        Date_of_First_Delinquency: '',
        Date_Closed: '',
        Date_of_Last_Payment: 20240611,
        SuitFiledWillfulDefaultWrittenOffStatus: '',
        SuitFiled_WillfulDefault: '',
        Written_off_Settled_Status: '',
        Value_of_Credits_Last_Month: '',
        Occupation_Code: '',
        Settlement_Amount: '',
        Value_of_Collateral: '',
        Type_of_Collateral: '',
        Written_Off_Amt_Total: '',
        Written_Off_Amt_Principal: '',
        Rate_of_Interest: '',
        Repayment_Tenure: 0,
        Promotional_Rate_Flag: '',
        Income: '',
        Income_Indicator: '',
        Income_Frequency_Indicator: '',
        DefaultStatusDate: '',
        LitigationStatusDate: '',
        WriteOffStatusDate: '',
        DateOfAddition: 20240131,
        CurrencyCode: 'INR',
        Subscriber_comments: '',
        Consumer_comments: '',
        AccountHoldertypeCode: 1,
        CAIS_Account_History: [
            { Year: 2024, Month: 6, Days_Past_Due: 0, Asset_Classification: '?' },
            { Year: 2024, Month: 5, Days_Past_Due: 0, Asset_Classification: '?' },
            { Year: 2024, Month: 4, Days_Past_Due: 0, Asset_Classification: '?' }
        ],
        CAIS_Holder_Details: sharedHolderDetails,
        CAIS_Holder_Address_Details: sharedHolderAddress,
        CAIS_Holder_Phone_Details: sharedHolderPhone,
        CAIS_Holder_ID_Details: sharedHolderId,
        ...overrides
    };
}
const baseMockResponse = {
    data: {
        client_id: 'credit_report_experian_SivVmssPcdDwdnhnqghz',
        name: 'Vishal Rathore',
        mobile: '8890858585',
        pan: 'FPVPR1234Q',
        credit_score: '792',
        credit_report: {
            CreditProfileHeader: {
                ReportDate: 20240705,
                ReportTime: 172347,
                Version: 'V2.4',
                ReportNumber: 1720180426926
            },
            Current_Application: {
                Current_Application_Details: {
                    Enquiry_Reason: 99,
                    Finance_Purpose: 99,
                    Amount_Financed: 0,
                    Duration_Of_Agreement: 0,
                    Current_Applicant_Details: {
                        Last_Name: 'SINGH Mirzapur',
                        First_Name: 'Munna Bhaiya',
                        Middle_Name1: '',
                        Middle_Name2: '',
                        Middle_Name3: '',
                        Gender_Code: 1,
                        IncomeTaxPan: 'FPVPR1234Q',
                        Date_Of_Birth_Applicant: 19971008,
                        Telephone_Number_Applicant_1st: '',
                        Telephone_Extension: '',
                        Telephone_Type: '',
                        MobilePhoneNumber: 8890858585,
                        EMailId: ''
                    },
                    Current_Other_Details: {
                        Income: 0,
                        Marital_Status: '',
                        Employment_Status: '',
                        Time_with_Employer: '',
                        Number_of_Major_Credit_Card_Held: ''
                    },
                    Current_Applicant_Address_Details: {
                        FlatNoPlotNoHouseNo: 'PLOT NO A 403 RAMNAGRIYA NEAR SKIT',
                        BldgNoSocietyName: '',
                        RoadNoNameAreaLocality: '',
                        City: 'Jaipur',
                        Landmark: '',
                        State: 8,
                        PINCode: 302033,
                        Country_Code: 'IB'
                    },
                    Current_Applicant_Additional_AddressDetails: ''
                }
            },
            CAIS_Account: {
                CAIS_Summary: {
                    Credit_Account: {
                        CreditAccountTotal: 44,
                        CreditAccountActive: 15,
                        CreditAccountDefault: 0,
                        CreditAccountClosed: 29,
                        CADSuitFiledCurrentBalance: 0
                    },
                    Total_Outstanding_Balance: {
                        Outstanding_Balance_Secured: 0,
                        Outstanding_Balance_Secured_Percentage: 0,
                        Outstanding_Balance_UnSecured: 112480,
                        Outstanding_Balance_UnSecured_Percentage: 92,
                        Outstanding_Balance_All: 122679
                    }
                },
                CAIS_Account_DETAILS: [
                    buildAccountDetail({
                        Identification_Number: 'PVTXXXXXXXX',
                        Account_Number: 'XXXXXXXXXXXX0578',
                        Account_Type: 10,
                        Open_Date: 20230209,
                        Credit_Limit_Amount: 16000,
                        Highest_Credit_or_Original_Loan_Amount: 15469,
                        Current_Balance: 9829,
                        Date_Reported: 20240531,
                        Date_of_Last_Payment: 20240511,
                        DateOfAddition: 20230228
                    }),
                    buildAccountDetail({
                        Identification_Number: 'PVTXXXXXXXX',
                        Account_Number: 'XXXXXXXXXXXXXXX7843',
                        Account_Type: 10,
                        Open_Date: 20230519,
                        Credit_Limit_Amount: 20000,
                        Highest_Credit_or_Original_Loan_Amount: 20127,
                        Current_Balance: 4467,
                        Date_Reported: 20240519,
                        Date_of_Last_Payment: '',
                        DateOfAddition: 20230519
                    }),
                    buildAccountDetail({
                        Identification_Number: 'PVTXXXXXXXX',
                        Account_Number: 'XXXXXXXXXXXXXXX6475',
                        Account_Type: 10,
                        Open_Date: 20230502,
                        Credit_Limit_Amount: 25000,
                        Highest_Credit_or_Original_Loan_Amount: 25423,
                        Current_Balance: 10627,
                        Date_Reported: 20240622,
                        Date_of_Last_Payment: 20240611,
                        Rate_of_Interest: 45,
                        DateOfAddition: 20240422
                    }),
                    buildAccountDetail({
                        Identification_Number: 'PVTXXXXXXXX',
                        Account_Number: 'XXXXXXXXXXXX3742',
                        Account_Type: 10,
                        Open_Date: 20240307,
                        Credit_Limit_Amount: 16000,
                        Highest_Credit_or_Original_Loan_Amount: 3054,
                        Current_Balance: 3054,
                        Date_Reported: 20240531,
                        Date_of_Last_Payment: 20240513,
                        DateOfAddition: 20240430
                    }),
                    buildAccountDetail({
                        Identification_Number: 'NBFXXXXXXXX',
                        Portfolio_Type: 'I',
                        Account_Number: 'XXXXXXXXXXXXX0088',
                        Account_Type: 6,
                        Open_Date: 20220921,
                        Credit_Limit_Amount: '',
                        Highest_Credit_or_Original_Loan_Amount: 15000,
                        Terms_Duration: 24,
                        Terms_Frequency: 'M',
                        Current_Balance: 809,
                        Date_Reported: 20240531,
                        Date_of_Last_Payment: 20240401,
                        SuitFiled_WillfulDefault: 0,
                        Repayment_Tenure: 24,
                        DateOfAddition: 20220930
                    }),
                    buildAccountDetail({
                        Identification_Number: 'PVTXXXXXXXX',
                        Portfolio_Type: 'I',
                        Account_Number: 'XXXXXXXXXXX7938',
                        Account_Type: 13,
                        Open_Date: 20201017,
                        Credit_Limit_Amount: '',
                        Highest_Credit_or_Original_Loan_Amount: 114000,
                        Terms_Duration: 36,
                        Terms_Frequency: 'M',
                        Payment_History_Profile: 0,
                        Current_Balance: 0,
                        Date_Reported: 20231130,
                        Date_of_Last_Payment: 20231005,
                        Occupation_Code: 'S',
                        Value_of_Collateral: 161424,
                        Written_Off_Amt_Total: 0,
                        Written_Off_Amt_Principal: 0,
                        Repayment_Tenure: 36,
                        DateOfAddition: 20201031
                    })
                ]
            },
            Match_result: {
                Exact_match: 'Y'
            },
            TotalCAPS_Summary: {
                TotalCAPSLast7Days: 3,
                TotalCAPSLast30Days: 3,
                TotalCAPSLast90Days: 3,
                TotalCAPSLast180Days: 4
            },
            CAPS: {
                CAPS_Summary: {
                    CAPSLast7Days: 0,
                    CAPSLast30Days: 0,
                    CAPSLast90Days: 0,
                    CAPSLast180Days: 1
                },
                CAPS_Application_Details: [
                    {
                        Subscriber_code: 'OTHXXXXXXXX',
                        Subscriber_Name: 'XXXXXXXXXX',
                        Date_of_Request: 20240111,
                        ReportTime: 171328,
                        ReportNumber: 1704973408026,
                        Enquiry_Reason: 7,
                        Finance_Purpose: 99,
                        Amount_Financed: 10000,
                        Duration_Of_Agreement: 36
                    }
                ]
            },
            NonCreditCAPS: {
                NonCreditCAPS_Summary: {
                    NonCreditCAPSLast7Days: 3,
                    NonCreditCAPSLast30Days: 3,
                    NonCreditCAPSLast90Days: 3,
                    NonCreditCAPSLast180Days: 3
                },
                CAPS_Application_Details: [
                    {
                        Subscriber_code: 'OTHXXXXXXXX',
                        Subscriber_Name: 'XXXXXXXXXX',
                        Date_of_Request: 20240705,
                        ReportTime: 172345,
                        ReportNumber: 1720180425800,
                        Enquiry_Reason: 99,
                        Finance_Purpose: 99,
                        Amount_Financed: 0,
                        Duration_Of_Agreement: 0
                    }
                ]
            },
            SCORE: {
                FCIREXScore: 792,
                FCIREXScoreConfidLevel: ''
            }
        }
    },
    status_code: 200,
    success: true,
    message: 'Success',
    message_code: 'success'
};
function buildExperianMockResponse(payload) {
    const response = structuredClone(baseMockResponse);
    response.data.name = payload.name;
    response.data.mobile = payload.mobile;
    response.data.pan = payload.pan;
    response.data.credit_report.Current_Application.Current_Application_Details.Current_Applicant_Details.IncomeTaxPan =
        payload.pan;
    response.data.credit_report.Current_Application.Current_Application_Details.Current_Applicant_Details.MobilePhoneNumber =
        Number(payload.mobile);
    for (const account of response.data.credit_report.CAIS_Account.CAIS_Account_DETAILS) {
        account.CAIS_Holder_Details = account.CAIS_Holder_Details.map((holder) => ({
            ...holder,
            Income_TAX_PAN: payload.pan
        }));
        account.CAIS_Holder_Phone_Details = account.CAIS_Holder_Phone_Details.map((phone) => ({
            ...phone,
            Mobile_Telephone_Number: phone.Mobile_Telephone_Number === '' ? phone.Mobile_Telephone_Number : Number(payload.mobile),
            Telephone_Number: typeof phone.Telephone_Number === 'number' ? Number(payload.mobile) : phone.Telephone_Number
        }));
        account.CAIS_Holder_ID_Details = account.CAIS_Holder_ID_Details.map((id) => ({
            ...id,
            Income_TAX_PAN: payload.pan
        }));
    }
    return response;
}
