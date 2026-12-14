import crypto from 'node:crypto';
import { del, get, list, put } from '@vercel/blob';

const MAX_UPLOAD_BYTES = 4.5 * 1024 * 1024;

export function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export function getBlobAuthOptions() {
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

export function isAuthorized(request) {
  const ownerPasscode = process.env.OWNER_PASSCODE;
  if (!ownerPasscode) return false;
  const provided = request.headers.get('x-owner-passcode') || '';
  const expectedDigest = crypto.createHash('sha256').update(ownerPasscode).digest();
  const providedDigest = crypto.createHash('sha256').update(provided).digest();
  return crypto.timingSafeEqual(expectedDigest, providedDigest);
}

export function getConfigStatus() {
  const authOpts = getBlobAuthOptions();
  return {
    blobConfigured: Boolean(authOpts),
    authMode: authOpts?.token ? 'token' : authOpts?.storeId ? 'oidc' : 'none',
    passcodeConfigured: Boolean(process.env.OWNER_PASSCODE),
  };
}

export async function streamToJson(stream) {
  const text = await new Response(stream).text();
  return JSON.parse(text);
}

export async function getWithAutoAccess(urlOrPathname, authOpts, preferredAccess) {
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

export async function putWithAutoAccess(pathname, body, options, preferredAccess) {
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

export function sanitizeFileName(rawName, fallbackName, defaultExt) {
  const base = (rawName || fallbackName)
    .split(/[\\/]/)
    .pop()
    .replace(/[^a-zA-Z0-9 ._-]/g, '_')
    .trim();
  const clean = base || fallbackName;
  if (!defaultExt) return clean;
  return clean.toLowerCase().endsWith(defaultExt) ? clean : `${clean}${defaultExt}`;
}

export function detectImageContentType(buffer) {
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

export function detectPdfContentType(buffer) {
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
  return null;
}

/**
 * Creates GET/POST/DELETE handlers backed by Vercel Blob (supports OIDC & private stores).
 */
export function createBlobAssetHandlers({
  apiPath,
  statePathname,
  blobPrefix,
  defaultFileName,
  defaultExt,
  filenameHeader,
  detectContentType,
  invalidTypeError,
  assetLabel,
}) {
  async function readBlobState(authOpts) {
    if (!authOpts) return null;
    const { blobs } = await list({ prefix: statePathname, ...authOpts });
    const stateBlob = blobs.find((item) => item.pathname === statePathname);
    if (!stateBlob) return null;

    const { result } = await getWithAutoAccess(stateBlob.pathname, authOpts);
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    return streamToJson(result.stream);
  }

  async function writeBlobState(state, authOpts, preferredAccess) {
    await putWithAutoAccess(
      statePathname,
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

  async function GET(request) {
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
          return jsonResponse({ error: `${assetLabel} file not found.` }, 404);
        }

        const { result } = await getWithAutoAccess(
          state.pathname || state.url,
          authOpts,
          state.access
        );
        if (!result || result.statusCode !== 200 || !result.stream) {
          return jsonResponse({ error: `${assetLabel} file not found in Blob storage.` }, 404);
        }

        const fileName = sanitizeFileName(state.fileName, defaultFileName, defaultExt);
        return new Response(result.stream, {
          status: 200,
          headers: {
            'Content-Type': state.contentType || result.blob.contentType || 'application/octet-stream',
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
        url: `${apiPath}?file=1&v=${version}`,
        fileName: state.fileName || defaultFileName,
        contentType: state.contentType || '',
        sizeBytes: state.sizeBytes || 0,
        updatedAt: state.updatedAt || '',
        ...config,
      });
    } catch (err) {
      console.error(`GET ${apiPath} error:`, err);
      if (serveFile) {
        return jsonResponse({ error: `Failed to load ${assetLabel.toLowerCase()} file.` }, 500);
      }
      return jsonResponse({ source: 'static-fallback', ...config });
    }
  }

  async function POST(request) {
    const config = getConfigStatus();
    const authOpts = getBlobAuthOptions();
    if (!config.passcodeConfigured || !authOpts) {
      return jsonResponse(
        {
          error:
            `Live ${assetLabel.toLowerCase()} management requires a connected Vercel Blob store (BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN) and OWNER_PASSCODE in Vercel Environment Variables.`,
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

    try {
      const arrayBuffer = await request.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (buffer.length > MAX_UPLOAD_BYTES) {
        return jsonResponse({ error: 'File must be under 4.5 MB for serverless upload.' }, 413);
      }

      const contentType = detectContentType(buffer);
      if (!contentType) {
        return jsonResponse({ error: invalidTypeError }, 400);
      }

      const fileName = sanitizeFileName(
        request.headers.get(filenameHeader),
        defaultFileName,
        defaultExt
      );
      const prevState = await readBlobState(authOpts);

      const { blob: uploadedBlob, access } = await putWithAutoAccess(
        `${blobPrefix}${fileName}`,
        buffer,
        {
          addRandomSuffix: true,
          contentType,
          ...authOpts,
        },
        prevState?.access
      );

      if (prevState?.url) {
        try {
          await del(prevState.url, authOpts);
        } catch (cleanupErr) {
          console.error(`Old ${assetLabel.toLowerCase()} blob cleanup failed:`, cleanupErr);
        }
      }

      const updatedAt = new Date().toISOString();
      const nextState = {
        status: 'active',
        access,
        pathname: uploadedBlob.pathname,
        url: uploadedBlob.url,
        fileName,
        contentType,
        sizeBytes: buffer.length,
        updatedAt,
      };
      await writeBlobState(nextState, authOpts, access);

      return jsonResponse({
        source: 'blob',
        exists: true,
        url: `${apiPath}?file=1&v=${encodeURIComponent(updatedAt)}`,
        fileName: nextState.fileName,
        contentType: nextState.contentType,
        sizeBytes: nextState.sizeBytes,
        updatedAt: nextState.updatedAt,
        ...config,
      });
    } catch (err) {
      console.error(`POST ${apiPath} error:`, err);
      return jsonResponse(
        { error: err?.message || `Failed to upload ${assetLabel.toLowerCase()} to Vercel Blob.` },
        500
      );
    }
  }

  async function DELETE(request) {
    const config = getConfigStatus();
    const authOpts = getBlobAuthOptions();
    if (!config.passcodeConfigured || !authOpts) {
      return jsonResponse(
        {
          error:
            `Live ${assetLabel.toLowerCase()} management requires a connected Vercel Blob store (BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN) and OWNER_PASSCODE in Vercel Environment Variables.`,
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
          console.error(`${assetLabel} blob deletion failed:`, cleanupErr);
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
      console.error(`DELETE ${apiPath} error:`, err);
      return jsonResponse({ error: `Failed to remove ${assetLabel.toLowerCase()}.` }, 500);
    }
  }

  return { GET, POST, DELETE };
}
