import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const RESUME_PDF_PATH = path.join(PUBLIC_DIR, 'resume.pdf');
const RESUME_META_PATH = path.join(PUBLIC_DIR, 'resume-meta.json');
const PHOTO_PATH = path.join(PUBLIC_DIR, 'profile-photo.jpg');
const PHOTO_META_PATH = path.join(PUBLIC_DIR, 'profile-photo-meta.json');
const CERTS_DIR = path.join(PUBLIC_DIR, 'certificates');
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function detectPdfType(buffer) {
  return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-'
    ? 'application/pdf'
    : null;
}

function detectImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

function readAssetStatus(filePath, metaPath, fallbackName, defaultContentType) {
  if (!fs.existsSync(filePath)) {
    return { exists: false };
  }
  const stats = fs.statSync(filePath);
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
    contentType: meta.contentType || defaultContentType,
    sizeBytes: stats.size,
    updatedAt: meta.updatedAt || stats.mtime.toISOString(),
  };
}

function sanitizeFileName(rawName, fallbackName, defaultExt) {
  const base = path.basename(rawName || fallbackName).replace(/[^a-zA-Z0-9 ._-]/g, '_').trim();
  const clean = base || fallbackName;
  if (!defaultExt) return clean;
  return clean.toLowerCase().endsWith(defaultExt) ? clean : `${clean}${defaultExt}`;
}

function serveAssetFile(req, res, next, filePath, metaPath, fallbackName, defaultContentType) {
  if (!fs.existsSync(filePath)) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    next();
    return;
  }
  const status = readAssetStatus(filePath, metaPath, fallbackName, defaultContentType);
  res.statusCode = 200;
  res.setHeader('Content-Type', status.contentType || defaultContentType);
  res.setHeader('Content-Length', String(status.sizeBytes || 0));
  res.setHeader('Content-Disposition', `inline; filename="${status.fileName}"`);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

function handleAssetMutation(
  req,
  res,
  {
    targetDir,
    filePath,
    metaPath,
    fallbackName,
    defaultExt,
    defaultContentType,
    filenameHeader,
    detectType,
    invalidError,
  }
) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'GET') {
    res.statusCode = 200;
    res.end(JSON.stringify(readAssetStatus(filePath, metaPath, fallbackName, defaultContentType)));
    return;
  }

  if (req.method === 'DELETE') {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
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
      if (totalBytes > MAX_UPLOAD_BYTES) {
        aborted = true;
        res.statusCode = 413;
        res.end(JSON.stringify({ error: 'File exceeds the 10 MB size limit.' }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (aborted) return;
      const buffer = Buffer.concat(chunks);
      const detectedType = detectType(buffer);
      if (!detectedType) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: invalidError }));
        return;
      }

      fs.mkdirSync(targetDir, { recursive: true });
      const rawHeader = req.headers[filenameHeader];
      const fileName = sanitizeFileName(
        Array.isArray(rawHeader) ? rawHeader[0] : rawHeader,
        fallbackName,
        defaultExt
      );
      const meta = {
        fileName,
        contentType: detectedType,
        sizeBytes: buffer.length,
        updatedAt: new Date().toISOString(),
      };

      fs.writeFileSync(filePath, buffer);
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
        serveAssetFile(
          req,
          res,
          next,
          RESUME_PDF_PATH,
          RESUME_META_PATH,
          'Navaneet Resume.pdf',
          'application/pdf'
        );
      });

      server.middlewares.use('/__owner/resume', (req, res) => {
        handleAssetMutation(req, res, {
          targetDir: PUBLIC_DIR,
          filePath: RESUME_PDF_PATH,
          metaPath: RESUME_META_PATH,
          fallbackName: 'Navaneet Resume.pdf',
          defaultExt: '.pdf',
          defaultContentType: 'application/pdf',
          filenameHeader: 'x-resume-filename',
          detectType: detectPdfType,
          invalidError: 'Invalid file. Please upload a valid PDF document.',
        });
      });

      server.middlewares.use('/profile-photo.jpg', (req, res, next) => {
        serveAssetFile(
          req,
          res,
          next,
          PHOTO_PATH,
          PHOTO_META_PATH,
          'Navaneet Profile.jpg',
          'image/jpeg'
        );
      });

      server.middlewares.use('/__owner/profile-photo', (req, res) => {
        handleAssetMutation(req, res, {
          targetDir: PUBLIC_DIR,
          filePath: PHOTO_PATH,
          metaPath: PHOTO_META_PATH,
          fallbackName: 'Navaneet Profile.jpg',
          defaultExt: '',
          defaultContentType: 'image/jpeg',
          filenameHeader: 'x-photo-filename',
          detectType: detectImageType,
          invalidError: 'Invalid image. Please upload a JPG, PNG, or WebP photo.',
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
        serveAssetFile(req, res, next, pdfPath, metaPath, `${certId}.pdf`, 'application/pdf');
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
                result[id] = readAssetStatus(pdfPath, metaPath, entry, 'application/pdf');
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
        handleAssetMutation(req, res, {
          targetDir: CERTS_DIR,
          filePath: pdfPath,
          metaPath,
          fallbackName: `${cleanUrl}.pdf`,
          defaultExt: '.pdf',
          defaultContentType: 'application/pdf',
          filenameHeader: 'x-certificate-filename',
          detectType: detectPdfType,
          invalidError: 'Invalid file. Please upload a valid PDF document.',
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localOwnerAssetsPlugin()],
});
