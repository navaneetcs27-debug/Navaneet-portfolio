import crypto from 'node:crypto';
import { del, get, list, put } from '@vercel/blob';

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

function getBlobAuthOptions() {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return { token: process.env.BLOB_READ_WRITE_TOKEN };
  }
  const tokenEntry = Object.entries(process.env).find(
    ([key, value]) => key.endsWith('_READ_WRITE_TOKEN') && Boolean(value)
  );
  if (tokenEntry) {
    return { token: tokenEntry[1] };
  }

  if (process.env.BLOB_STORE_ID) {
    return { storeId: process.env.BLOB_STORE_ID };
  }
  const storeEntry = Object.entries(process.env).find(
    ([key, value]) => key.endsWith('_STORE_ID') && Boolean(value)
  );
  if (storeEntry) {
    return { storeId: storeEntry[1] };
  }

  return null;
}

function sanitizeFileName(rawName) {
  const base = (rawName || 'Navaneet Resume.pdf')
    .split(/[\\/]/)
    .pop()
    .replace(/[^a-zA-Z0-9 ._-]/g, '_')
    .trim();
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
  const authOpts = getBlobAuthOptions();
  return {
    blobConfigured: Boolean(authOpts),
    authMode: authOpts?.token ? 'token' : authOpts?.storeId ? 'oidc' : 'none',
    passcodeConfigured: Boolean(process.env.OWNER_PASSCODE),
  };
}

async function streamToJson(stream) {
  const text = await new Response(stream).text();
  return JSON.parse(text);
}

async function getWithAutoAccess(urlOrPathname, authOpts, preferredAccess) {
  const order = preferredAccess === 'public' ? ['public', 'private'] : ['private', 'public'];
  let lastError;
  for (const access of order) {
    try {
      const result = await get(urlOrPathname, { access, useCache: false, ...authOpts });
      if (result) {
        return { result, access };
      }
      return { result: null, access };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

async function putWithAutoAccess(pathname, body, options, preferredAccess) {
  const order = preferredAccess === 'public' ? ['public', 'private'] : ['private', 'public'];
  let lastError;
  for (const access of order) {
    try {
      const blob = await put(pathname, body, { ...options, access });
      return { blob, access };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

async function readBlobState(authOpts) {
  if (!authOpts) return null;

  const { blobs } = await list({ prefix: STATE_PATHNAME, ...authOpts });
  const stateBlob = blobs.find((item) => item.pathname === STATE_PATHNAME);
  if (!stateBlob) return null;

  const { result } = await getWithAutoAccess(stateBlob.pathname, authOpts);
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  return streamToJson(result.stream);
}

async function writeBlobState(state, authOpts, preferredAccess) {
  await putWithAutoAccess(
    STATE_PATHNAME,
    JSON.stringify(state),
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

export async function GET(request) {
  const config = getConfigStatus();
  const authOpts = getBlobAuthOptions();
  const urlObj = new URL(request.url);
  const serveFile = urlObj.searchParams.get('file') === '1';

  if (!authOpts) {
    if (serveFile) {
      return jsonResponse({ error: 'Blob storage is not configured.' }, 404);
    }
    return jsonResponse({ source: 'static-fallback', ...config });
  }

  try {
    const state = await readBlobState(authOpts);

    if (serveFile) {
      if (!state || state.status !== 'active' || !(state.pathname || state.url)) {
        return jsonResponse({ error: 'Resume file not found.' }, 404);
      }

      const { result } = await getWithAutoAccess(
        state.pathname || state.url,
        authOpts,
        state.access
      );
      if (!result || result.statusCode !== 200 || !result.stream) {
        return jsonResponse({ error: 'Resume file not found in Blob storage.' }, 404);
      }

      const fileName = sanitizeFileName(state.fileName);
      return new Response(result.stream, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="${fileName}"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    if (!state) {
      return jsonResponse({ source: 'static-fallback', ...config });
    }
    if (state.status === 'removed') {
      return jsonResponse({ source: 'blob', exists: false, ...config });
    }

    const version = encodeURIComponent(state.updatedAt || Date.now());
    return jsonResponse({
      source: 'blob',
      exists: true,
      url: `/api/resume?file=1&v=${version}`,
      fileName: state.fileName || 'Navaneet Resume.pdf',
      sizeBytes: state.sizeBytes || 0,
      updatedAt: state.updatedAt || '',
      ...config,
    });
  } catch (err) {
    console.error('GET /api/resume error:', err);
    if (serveFile) {
      return jsonResponse({ error: 'Failed to load resume file.' }, 500);
    }
    return jsonResponse({ source: 'static-fallback', ...config });
  }
}

export async function POST(request) {
  const config = getConfigStatus();
  const authOpts = getBlobAuthOptions();
  if (!config.passcodeConfigured || !authOpts) {
    return jsonResponse(
      {
        error:
          'Live resume management requires a connected Vercel Blob store (BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN) and OWNER_PASSCODE in Vercel Environment Variables.',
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
    const prevState = await readBlobState(authOpts);

    const { blob: pdfBlob, access } = await putWithAutoAccess(
      `portfolio/${fileName}`,
      buffer,
      {
        addRandomSuffix: true,
        contentType: 'application/pdf',
        ...authOpts,
      },
      prevState?.access
    );

    if (prevState?.url) {
      try {
        await del(prevState.url, authOpts);
      } catch (cleanupErr) {
        console.error('Old resume blob cleanup failed:', cleanupErr);
      }
    }

    const updatedAt = new Date().toISOString();
    const nextState = {
      status: 'active',
      access,
      pathname: pdfBlob.pathname,
      url: pdfBlob.url,
      fileName,
      sizeBytes: buffer.length,
      updatedAt,
    };
    await writeBlobState(nextState, authOpts, access);

    return jsonResponse({
      source: 'blob',
      exists: true,
      url: `/api/resume?file=1&v=${encodeURIComponent(updatedAt)}`,
      fileName: nextState.fileName,
      sizeBytes: nextState.sizeBytes,
      updatedAt: nextState.updatedAt,
      ...config,
    });
  } catch (err) {
    console.error('POST /api/resume error:', err);
    return jsonResponse(
      { error: err?.message || 'Failed to upload resume to Vercel Blob.' },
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
          'Live resume management requires a connected Vercel Blob store (BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN) and OWNER_PASSCODE in Vercel Environment Variables.',
        ...config,
      },
      503
    );
  }

  if (!isAuthorized(request)) {
    return jsonResponse({ error: 'Invalid owner passcode.' }, 401);
  }

  try {
    const prevState = await readBlobState(authOpts);
    if (prevState?.url) {
      try {
        await del(prevState.url, authOpts);
      } catch (cleanupErr) {
        console.error('Resume blob deletion failed:', cleanupErr);
      }
    }

    await writeBlobState(
      {
        status: 'removed',
        access: prevState?.access || 'private',
        updatedAt: new Date().toISOString(),
      },
      authOpts,
      prevState?.access
    );

    return jsonResponse({ source: 'blob', exists: false, ...config });
  } catch (err) {
    console.error('DELETE /api/resume error:', err);
    return jsonResponse({ error: err?.message || 'Failed to remove resume.' }, 500);
  }
}
