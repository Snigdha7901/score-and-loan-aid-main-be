"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.downloadReport = void 0;
const storage_1 = require("@google-cloud/storage");
const getReportDataFromDB_1 = require("../services/getReportDataFromDB");
const creditReportTemplate_1 = require("../templates/creditReportTemplate");
const uuid_1 = require("uuid");
const path_1 = __importDefault(require("path"));
const promises_1 = __importDefault(require("fs/promises"));
const storage = new storage_1.Storage();
const bucketName = process.env.GCS_BUCKET_NAME;
const downloadReport = async (req, res) => {
    try {
        // 1. Verify user (implement your own logic)
        const userId = req.user?.id; // adjust as per your auth
        if (!userId)
            return res.status(401).json({ error: 'Unauthorized' });
        // 2. Fetch report data from DB
        const reportData = await (0, getReportDataFromDB_1.getReportDataFromDB)(userId); // implement this in experianService
        if (!reportData)
            return res.status(404).json({ error: 'Report not found' });
        // 3. Render HTML template
        const html = (0, creditReportTemplate_1.renderReportHtml)(reportData);
        // 4. Generate PDF (using e.g. puppeteer)
        const puppeteer = require('puppeteer');
        const pdfPath = path_1.default.join('/tmp', `${(0, uuid_1.v4)()}.pdf`);
        const browser = await puppeteer.launch({ args: ['--no-sandbox'] });
        const page = await browser.newPage();
        await page.setContent(html);
        await page.pdf({ path: pdfPath, format: 'A4' });
        await browser.close();
        // 5. Upload to GCS
        const gcsFileName = `reports/${userId}-${Date.now()}.pdf`;
        await storage.bucket(bucketName).upload(pdfPath, {
            destination: gcsFileName,
            contentType: 'application/pdf',
            metadata: { cacheControl: 'private, max-age=0, no-transform' },
        });
        await promises_1.default.unlink(pdfPath);
        // 6. Get signed URL
        const [url] = await storage
            .bucket(bucketName)
            .file(gcsFileName)
            .getSignedUrl({ action: 'read', expires: Date.now() + 5 * 60 * 1000 });
        // 7. Return URL
        return res.json({ url });
    }
    catch (err) {
        return res.status(500).json({ error: 'Failed to generate/download report', details: err instanceof Error ? err.message : err });
    }
};
exports.downloadReport = downloadReport;
