import { Request, Response } from 'express';
import { Storage } from '@google-cloud/storage';
import { getReportDataFromDB } from '../services/getReportDataFromDB';
import { renderReportHtml } from '../templates/creditReportTemplate';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs/promises';

const storage = new Storage();
const bucketName = process.env.GCS_BUCKET_NAME!;

export const downloadReport = async (req: Request, res: Response) => {
  try {
    // 1. Verify user (implement your own logic)
    const userId = req.user?.id; // adjust as per your auth
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    // 2. Fetch report data from DB
    const reportData = await getReportDataFromDB(userId); // implement this in experianService
    if (!reportData) return res.status(404).json({ error: 'Report not found' });

    // 3. Render HTML template
    const html = renderReportHtml(reportData);

    // 4. Generate PDF (using e.g. puppeteer)
    const puppeteer = require('puppeteer');
    const pdfPath = path.join('/tmp', `${uuidv4()}.pdf`);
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
    await fs.unlink(pdfPath);

    // 6. Get signed URL
    const [url] = await storage
      .bucket(bucketName)
      .file(gcsFileName)
      .getSignedUrl({ action: 'read', expires: Date.now() + 5 * 60 * 1000 });

    // 7. Return URL
    return res.json({ url });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate/download report', details: err instanceof Error ? err.message : err });
  }
};
