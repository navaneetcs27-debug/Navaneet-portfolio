import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const RESUME_PDF_PATH = path.join(PUBLIC_DIR, 'resume.pdf');
const RESUME_META_PATH = path.join(PUBLIC_DIR, 'resume-meta.json');
const CERTS_DIR = path.join(PUBLIC_DIR, 'certificates');
const MAX_PDF_BYTES = 10 * 1024 * 1024;

function readPdfStatus(pdfPath, metaPath, fallbackName) {
  if (!fs.existsSync(pdfPath)) {
    return { exists: false };
  }
  const stats = fs.statSync(pdfPath);
  let meta = {};
  if (fs.existsSync(metaPath)) {
    try {
      meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    } catch {
      meta = {};
    }
  }
  return {
    exists: true,
    fileName: meta.fileName || fallbackName,
    sizeBytes: stats.size,
    updatedAt: meta.updatedAt || stats.mtime.toISOString(),
  };
}

function sanitizeFileName(rawName, fallbackName) {
  const base = path.basename(rawName || fallbackName).replace(/[^a-zA-Z0-9 ._-]/g, '_').trim();
  const clean = base || fallbackName;
  return clean.toLowerCase().endsWith('.pdf') ? clean : `${clean}.pdf`;
}

function servePdfFile(req, res, next, pdfPath, metaPath, fallbackName) {
  if (!fs.existsSync(pdfPath)) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    next();
    return;
  }
  const status = readPdfStatus(pdfPath, metaPath, fallbackName);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Length', String(status.sizeBytes || 0));
  res.setHeader('Content-Disposition', `inline; filename="${status.fileName}"`);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(pdfPath).pipe(res);
}

function handlePdfMutation(req, res, { targetDir, pdfPath, metaPath, fallbackName, filenameHeader }) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'GET') {
    res.statusCode = 200;
    res.end(JSON.stringify(readPdfStatus(pdfPath, metaPath, fallbackName)));
    return;
  }

  if (req.method === 'DELETE') {
    if (fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath);
    if (fs.existsSync(metaPath)) fs.unlinkSync(metaPath);
    res.statusCode = 200;
    res.end(JSON.stringify({ exists: false }));
    return;
  }

  if (req.method === 'POST') {
    const chunks = [];
    let totalBytes = 0;
    let aborted = false;

    req.on('data', (chunk) => {
      if (aborted) return;
      totalBytes += chunk.length;
      if (totalBytes > MAX_PDF_BYTES) {
        aborted = true;
        res.statusCode = 413;
        res.end(JSON.stringify({ error: 'PDF exceeds the 10 MB size limit.' }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (aborted) return;
      const buffer = Buffer.concat(chunks);
      if (buffer.length < 5 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'Invalid file. Please upload a valid PDF document.' }));
        return;
      }

      fs.mkdirSync(targetDir, { recursive: true });
      const rawHeader = req.headers[filenameHeader];
      const fileName = sanitizeFileName(
        Array.isArray(rawHeader) ? rawHeader[0] : rawHeader,
        fallbackName
      );
      const meta = {
        fileName,
        sizeBytes: buffer.length,
        updatedAt: new Date().toISOString(),
      };

      fs.writeFileSync(pdfPath, buffer);
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));

      res.statusCode = 200;
      res.end(JSON.stringify({ exists: true, ...meta }));
    });
    return;
  }

  res.statusCode = 405;
  res.end(JSON.stringify({ error: 'Method not allowed' }));
}

function getCertPaths(certId) {
  return {
    pdfPath: path.join(CERTS_DIR, `${certId}.pdf`),
    metaPath: path.join(CERTS_DIR, `${certId}.meta.json`),
  };
}

function localOwnerAssetsPlugin() {
  return {
    name: 'local-owner-assets',
    configureServer(server) {
      server.middlewares.use('/resume.pdf', (req, res, next) => {
        servePdfFile(req, res, next, RESUME_PDF_PATH, RESUME_META_PATH, 'Navaneet Resume.pdf');
      });

      server.middlewares.use('/__owner/resume', (req, res) => {
        handlePdfMutation(req, res, {
          targetDir: PUBLIC_DIR,
          pdfPath: RESUME_PDF_PATH,
          metaPath: RESUME_META_PATH,
          fallbackName: 'Navaneet Resume.pdf',
          filenameHeader: 'x-resume-filename',
        });
      });

      server.middlewares.use('/certificates/', (req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0].replace(/^\/+/, '');
        const match = cleanUrl.match(/^([a-z0-9-]+)\.pdf$/);
        if (!match) {
          next();
          return;
        }
        const certId = match[1];
        const { pdfPath, metaPath } = getCertPaths(certId);
        servePdfFile(req, res, next, pdfPath, metaPath, `${certId}.pdf`);
      });

      server.middlewares.use('/__owner/certificates', (req, res) => {
        const cleanUrl = (req.url || '').split('?')[0].replace(/^\/+/, '');

        if (!cleanUrl && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json');
          const result = {};
          if (fs.existsSync(CERTS_DIR)) {
            for (const entry of fs.readdirSync(CERTS_DIR)) {
              if (entry.endsWith('.pdf')) {
                const id = entry.slice(0, -4);
                const { pdfPath, metaPath } = getCertPaths(id);
                result[id] = readPdfStatus(pdfPath, metaPath, entry);
              }
            }
          }
          res.statusCode = 200;
          res.end(JSON.stringify(result));
          return;
        }

        if (!/^[a-z0-9-]+$/.test(cleanUrl)) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Invalid certificate identifier.' }));
          return;
        }

        const { pdfPath, metaPath } = getCertPaths(cleanUrl);
        handlePdfMutation(req, res, {
          targetDir: CERTS_DIR,
          pdfPath,
          metaPath,
          fallbackName: `${cleanUrl}.pdf`,
          filenameHeader: 'x-certificate-filename',
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localOwnerAssetsPlugin()],
});
