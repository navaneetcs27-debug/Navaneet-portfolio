import crypto from 'node:crypto';
import { del, list, put } from '@vercel/blob';

const STATE_PATHNAME = 'portfolio/resume-state.json';
const MAX_PDF_BYTES = 4.5 * 1024 * 1024;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

function sanitizeFileName(rawName) {
  const base = (rawName || 'Navaneet Resume.pdf').split(/[\\/]/).pop().replace(/[^a-zA-Z0-9 ._-]/g, '_').trim();
  const clean = base || 'Navaneet Resume.pdf';
  return clean.toLowerCase().endsWith('.pdf') ? clean : `${clean}.pdf`;
}

function isAuthorized(request) {
  const ownerPasscode = process.env.OWNER_PASSCODE;
  if (!ownerPasscode) return false;
  const provided = request.headers.get('x-owner-passcode') || '';
  const expectedDigest = crypto.createHash('sha256').update(ownerPasscode).digest();
  const providedDigest = crypto.createHash('sha256').update(provided).digest();
  return crypto.timingSafeEqual(expectedDigest, providedDigest);
}

function getConfigStatus() {
  return {
    blobConfigured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    passcodeConfigured: Boolean(process.env.OWNER_PASSCODE),
  };
}

async function readBlobState() {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return null;

  const { blobs } = await list({ prefix: STATE_PATHNAME, token });
  const stateBlob = blobs.find((item) => item.pathname === STATE_PATHNAME);
  if (!stateBlob) return null;

  const res = await fetch(`${stateBlob.url}?ts=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) return null;
  return res.json();
}

async function writeBlobState(state) {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  await put(STATE_PATHNAME, JSON.stringify(state), {
    access: 'public',
    allowOverwrite: true,
    addRandomSuffix: false,
    cacheControlMaxAge: 0,
    contentType: 'application/json',
    token,
  });
}

export async function GET() {
  const config = getConfigStatus();
  if (!config.blobConfigured) {
    return jsonResponse({ source: 'static-fallback', ...config });
  }

  try {
    const state = await readBlobState();
    if (!state) {
      return jsonResponse({ source: 'static-fallback', ...config });
    }
    if (state.status === 'removed') {
      return jsonResponse({ source: 'blob', exists: false, ...config });
    }
    return jsonResponse({
      source: 'blob',
      exists: true,
      url: state.url,
      fileName: state.fileName || 'Navaneet Resume.pdf',
      sizeBytes: state.sizeBytes || 0,
      updatedAt: state.updatedAt || '',
      ...config,
    });
  } catch (err) {
    console.error('GET /api/resume error:', err);
    return jsonResponse({ source: 'static-fallback', ...config });
  }
}

export async function POST(request) {
  const config = getConfigStatus();
  if (!config.passcodeConfigured || !config.blobConfigured) {
    return jsonResponse(
      {
        error: 'Live resume management requires BLOB_READ_WRITE_TOKEN and OWNER_PASSCODE in Vercel Environment Variables.',
        ...config,
      },
      503
    );
  }

  if (!isAuthorized(request)) {
    return jsonResponse({ error: 'Invalid owner passcode.' }, 401);
  }

  const action = request.headers.get('x-owner-action');
  if (action === 'verify') {
    return jsonResponse({ verified: true, ...config });
  }

  try {
    const arrayBuffer = await request.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.length > MAX_PDF_BYTES) {
      return jsonResponse({ error: 'PDF must be under 4.5 MB for serverless upload.' }, 413);
    }

    if (buffer.length < 5 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return jsonResponse({ error: 'Invalid file. Please upload a valid PDF document.' }, 400);
    }

    const fileName = sanitizeFileName(request.headers.get('x-resume-filename'));
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    const prevState = await readBlobState();

    const pdfBlob = await put(`portfolio/${fileName}`, buffer, {
      access: 'public',
      addRandomSuffix: true,
      contentType: 'application/pdf',
      token,
    });

    if (prevState?.url) {
      try {
        await del(prevState.url, { token });
      } catch (cleanupErr) {
        console.error('Old resume blob cleanup failed:', cleanupErr);
      }
    }

    const nextState = {
      status: 'active',
      url: pdfBlob.url,
      fileName,
      sizeBytes: buffer.length,
      updatedAt: new Date().toISOString(),
    };
    await writeBlobState(nextState);

    return jsonResponse({
      source: 'blob',
      exists: true,
      ...nextState,
      ...config,
    });
  } catch (err) {
    console.error('POST /api/resume error:', err);
    return jsonResponse({ error: 'Failed to upload resume to Vercel Blob.' }, 500);
  }
}

export async function DELETE(request) {
  const config = getConfigStatus();
  if (!config.passcodeConfigured || !config.blobConfigured) {
    return jsonResponse(
      {
        error: 'Live resume management requires BLOB_READ_WRITE_TOKEN and OWNER_PASSCODE in Vercel Environment Variables.',
        ...config,
      },
      503
    );
  }

  if (!isAuthorized(request)) {
    return jsonResponse({ error: 'Invalid owner passcode.' }, 401);
  }

  try {
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    const prevState = await readBlobState();
    if (prevState?.url) {
      try {
        await del(prevState.url, { token });
      } catch (cleanupErr) {
        console.error('Resume blob deletion failed:', cleanupErr);
      }
    }

    await writeBlobState({
      status: 'removed',
      updatedAt: new Date().toISOString(),
    });

    return jsonResponse({ source: 'blob', exists: false, ...config });
  } catch (err) {
    console.error('DELETE /api/resume error:', err);
    return jsonResponse({ error: 'Failed to remove resume.' }, 500);
  }
}
