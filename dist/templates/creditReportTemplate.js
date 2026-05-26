"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderReportHtml = renderReportHtml;
// src/templates/creditReportTemplate.ts
// This function should return a string of HTML for the PDF
function renderReportHtml(reportData) {
    // TODO: Use reportData fields to fill in the HTML template
    return `
    <html>
      <head>
        <title>Credit Report</title>
        <style>
          body { font-family: Arial, sans-serif; }
        </style>
      </head>
      <body>
        <h1>Credit Report for ${reportData.name}</h1>
        <p>Credit Score: ${reportData.credit_score}</p>
        <!-- Add more fields as needed -->
      </body>
    </html>
  `;
}
