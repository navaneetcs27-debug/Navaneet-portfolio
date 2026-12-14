import { del, list } from '@vercel/blob';
import {
  detectPdfContentType,
  getBlobAuthOptions,
  getConfigStatus,
  getWithAutoAccess,
  isAuthorized,
  jsonResponse,
  putWithAutoAccess,
  sanitizeFileName,
  streamToJson,
} from './_blobAsset.js';

const STATE_PATHNAME = 'portfolio/certificates-state.json';
const MAX_PDF_BYTES = 4.5 * 1024 * 1024;
const VALID_CERT_ID = /^[a-z0-9-]+$/;

async function readCertificatesMap(authOpts) {
  if (!authOpts) return null;
  const { blobs } = await list({ prefix: STATE_PATHNAME, ...authOpts });
  const stateBlob = blobs.find((item) => item.pathname === STATE_PATHNAME);
  if (!stateBlob) return {};

  const { result } = await getWithAutoAccess(stateBlob.pathname, authOpts);
  if (!result || result.statusCode !== 200 || !result.stream) return {};
  const parsed = await streamToJson(result.stream);
  return parsed && typeof parsed === 'object' ? parsed : {};
}

async function writeCertificatesMap(map, authOpts, preferredAccess) {
  await putWithAutoAccess(
    STATE_PATHNAME,
    JSON.stringify(map),
    {
      allowOverwrite: true,
      addRandomSuffix: false,
      cacheControlMaxAge: 0,
      contentType: 'application/json',
      ...authOpts,
    },
    preferredAccess
  );
}

function buildPublicMap(rawMap) {
  const result = {};
  for (const [id, entry] of Object.entries(rawMap || {})) {
    if (!entry || typeof entry !== 'object') continue;
    if (entry.status === 'removed') {
      result[id] = { exists: false, status: 'removed' };
      continue;
    }
    if (entry.status === 'active') {
      const version = encodeURIComponent(entry.updatedAt || Date.now());
      result[id] = {
        exists: true,
        status: 'active',
        url: `/api/certificates?id=${encodeURIComponent(id)}&file=1&v=${version}`,
        fileName: entry.fileName || `${id}.pdf`,
        sizeBytes: entry.sizeBytes || 0,
        updatedAt: entry.updatedAt || '',
      };
    }
  }
  return result;
}

export async function GET(request) {
  const config = getConfigStatus();
  const authOpts = getBlobAuthOptions();
  const urlObj = new URL(request.url);
  const certId = (urlObj.searchParams.get('id') || '').trim();
  const serveFile = urlObj.searchParams.get('file') === '1';

  if (!authOpts) {
    if (serveFile) {
      return jsonResponse({ error: 'Blob storage is not configured.' }, 404);
    }
    return jsonResponse({ source: 'static-fallback', certificates: {}, ...config });
  }

  if (serveFile && !VALID_CERT_ID.test(certId)) {
    return jsonResponse({ error: 'Invalid certificate identifier.' }, 400);
  }

  try {
    const rawMap = await readCertificatesMap(authOpts);

    if (serveFile) {
      const entry = rawMap?.[certId];
      if (!entry || entry.status !== 'active' || !(entry.pathname || entry.url)) {
        return jsonResponse({ error: 'Certificate PDF not found.' }, 404);
      }

      const { result } = await getWithAutoAccess(
        entry.pathname || entry.url,
        authOpts,
        entry.access
      );
      if (!result || result.statusCode !== 200 || !result.stream) {
        return jsonResponse({ error: 'Certificate PDF not found in Blob storage.' }, 404);
      }

      const fileName = sanitizeFileName(entry.fileName, `${certId}.pdf`, '.pdf');
      return new Response(result.stream, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="${fileName}"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    return jsonResponse({
      source: 'blob',
      certificates: buildPublicMap(rawMap),
      ...config,
    });
  } catch (err) {
    console.error('GET /api/certificates error:', err);
    if (serveFile) {
      return jsonResponse({ error: 'Failed to load certificate PDF.' }, 500);
    }
    return jsonResponse({ source: 'static-fallback', certificates: {}, ...config });
  }
}

export async function POST(request) {
  const config = getConfigStatus();
  const authOpts = getBlobAuthOptions();
  if (!config.passcodeConfigured || !authOpts) {
    return jsonResponse(
      {
        error:
          'Live certificate management requires a connected Vercel Blob store (BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN) and OWNER_PASSCODE in Vercel Environment Variables.',
        ...config,
      },
      503
    );
  }

  if (!isAuthorized(request)) {
    return jsonResponse({ error: 'Invalid owner passcode.' }, 401);
  }

  if (request.headers.get('x-owner-action') === 'verify') {
    return jsonResponse({ verified: true, ...config });
  }

  const urlObj = new URL(request.url);
  const certId = (urlObj.searchParams.get('id') || '').trim();
  if (!VALID_CERT_ID.test(certId)) {
    return jsonResponse({ error: 'Invalid certificate identifier.' }, 400);
  }

  try {
    const arrayBuffer = await request.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.length > MAX_PDF_BYTES) {
      return jsonResponse({ error: 'PDF must be under 4.5 MB for serverless upload.' }, 413);
    }

    if (!detectPdfContentType(buffer)) {
      return jsonResponse({ error: 'Invalid file. Please upload a valid PDF document.' }, 400);
    }

    const fileName = sanitizeFileName(
      request.headers.get('x-certificate-filename'),
      `${certId}.pdf`,
      '.pdf'
    );
    const rawMap = (await readCertificatesMap(authOpts)) || {};
    const prevEntry = rawMap[certId];

    const { blob: pdfBlob, access } = await putWithAutoAccess(
      `portfolio/certificates/${certId}-${fileName}`,
      buffer,
      {
        addRandomSuffix: true,
        contentType: 'application/pdf',
        ...authOpts,
      },
      prevEntry?.access
    );

    if (prevEntry?.url) {
      try {
        await del(prevEntry.url, authOpts);
      } catch (cleanupErr) {
        console.error('Old certificate blob cleanup failed:', cleanupErr);
      }
    }

    const updatedAt = new Date().toISOString();
    rawMap[certId] = {
      status: 'active',
      access,
      pathname: pdfBlob.pathname,
      url: pdfBlob.url,
      fileName,
      sizeBytes: buffer.length,
      updatedAt,
    };

    await writeCertificatesMap(rawMap, authOpts, access);

    return jsonResponse({
      source: 'blob',
      id: certId,
      exists: true,
      url: `/api/certificates?id=${encodeURIComponent(certId)}&file=1&v=${encodeURIComponent(updatedAt)}`,
      fileName,
      sizeBytes: buffer.length,
      updatedAt,
      ...config,
    });
  } catch (err) {
    console.error('POST /api/certificates error:', err);
    return jsonResponse(
      { error: err?.message || 'Failed to upload certificate PDF to Vercel Blob.' },
      500
    );
  }
}

export async function DELETE(request) {
  const config = getConfigStatus();
  const authOpts = getBlobAuthOptions();
  if (!config.passcodeConfigured || !authOpts) {
    return jsonResponse(
      {
        error:
          'Live certificate management requires a connected Vercel Blob store (BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN) and OWNER_PASSCODE in Vercel Environment Variables.',
        ...config,
      },
      503
    );
  }

  if (!isAuthorized(request)) {
    return jsonResponse({ error: 'Invalid owner passcode.' }, 401);
  }

  const urlObj = new URL(request.url);
  const certId = (urlObj.searchParams.get('id') || '').trim();
  if (!VALID_CERT_ID.test(certId)) {
    return jsonResponse({ error: 'Invalid certificate identifier.' }, 400);
  }

  try {
    const rawMap = (await readCertificatesMap(authOpts)) || {};
    const prevEntry = rawMap[certId];

    if (prevEntry?.url) {
      try {
        await del(prevEntry.url, authOpts);
      } catch (cleanupErr) {
        console.error('Certificate blob deletion failed:', cleanupErr);
      }
    }

    rawMap[certId] = {
      status: 'removed',
      access: prevEntry?.access || 'private',
      updatedAt: new Date().toISOString(),
    };
    await writeCertificatesMap(rawMap, authOpts, prevEntry?.access);

    return jsonResponse({ source: 'blob', id: certId, exists: false, ...config });
  } catch (err) {
    console.error('DELETE /api/certificates error:', err);
    return jsonResponse({ error: 'Failed to remove certificate PDF.' }, 500);
  }
}
