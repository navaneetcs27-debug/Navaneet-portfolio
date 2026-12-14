import { useCallback, useEffect, useState } from 'react';
import { resumeData } from '../data/resumeData';

const IS_LOCAL_OWNER = import.meta.env.DEV;

function buildPdfUrl(certId, updatedAt, fallbackUrl) {
  if (fallbackUrl) return fallbackUrl;
  const suffix = updatedAt ? `?v=${encodeURIComponent(updatedAt)}` : '';
  return `/certificates/${certId}.pdf${suffix}`;
}

export function useCertificatePdfs() {
  const [certFiles, setCertFiles] = useState({});

  const refresh = useCallback(async () => {
    const certs = [
      ...(resumeData.internshipCertificates || []),
      ...(resumeData.nptelCertificates || []),
    ];

    if (IS_LOCAL_OWNER) {
      try {
        const res = await fetch('/__owner/certificates');
        if (res.ok) {
          const map = await res.json();
          const next = {};
          for (const cert of certs) {
            const entry = map[cert.id];
            if (entry?.exists) {
              next[cert.id] = {
                exists: true,
                fileName: entry.fileName,
                sizeBytes: entry.sizeBytes,
                updatedAt: entry.updatedAt,
                url: buildPdfUrl(cert.id, entry.updatedAt, cert.fileUrl),
              };
            } else if (cert.fileUrl) {
              next[cert.id] = {
                exists: true,
                fileName: `${cert.id}.pdf`,
                url: cert.fileUrl,
              };
            }
          }
          setCertFiles(next);
          return;
        }
      } catch {
        // Fall through to static check
      }
    }

    const next = {};
    await Promise.all(
      certs.map(async (cert) => {
        if (cert.fileUrl) {
          next[cert.id] = {
            exists: true,
            fileName: `${cert.id}.pdf`,
            url: cert.fileUrl,
          };
          return;
        }

        try {
          const headRes = await fetch(`/certificates/${cert.id}.pdf`, { method: 'HEAD' });
          const contentType = headRes.headers.get('content-type') || '';
          if (headRes.ok && contentType.includes('application/pdf')) {
            let meta = {};
            try {
              const metaRes = await fetch(`/certificates/${cert.id}.meta.json`);
              if (
                metaRes.ok &&
                (metaRes.headers.get('content-type') || '').includes('application/json')
              ) {
                meta = await metaRes.json();
              }
            } catch {
              meta = {};
            }
            next[cert.id] = {
              exists: true,
              fileName: meta.fileName || `${cert.id}.pdf`,
              sizeBytes: meta.sizeBytes || 0,
              updatedAt: meta.updatedAt || '',
              url: `/certificates/${cert.id}.pdf`,
            };
          }
        } catch {
          // Certificate PDF not attached
        }
      })
    );

    setCertFiles(next);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const uploadCertificatePdf = async (certId, file) => {
    const buffer = await file.arrayBuffer();
    const res = await fetch(`/__owner/certificates/${certId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
        'X-Certificate-Filename': file.name,
      },
      body: buffer,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to upload certificate PDF.');
    }
    setCertFiles((prev) => ({
      ...prev,
      [certId]: {
        exists: true,
        fileName: data.fileName,
        sizeBytes: data.sizeBytes,
        updatedAt: data.updatedAt,
        url: buildPdfUrl(certId, data.updatedAt),
      },
    }));
    return data;
  };

  const removeCertificatePdf = async (certId) => {
    const res = await fetch(`/__owner/certificates/${certId}`, { method: 'DELETE' });
    if (!res.ok) {
      throw new Error('Failed to remove certificate PDF.');
    }
    setCertFiles((prev) => {
      const copy = { ...prev };
      delete copy[certId];
      return copy;
    });
  };

  return {
    certFiles,
    uploadCertificatePdf,
    removeCertificatePdf,
    isLocalOwner: IS_LOCAL_OWNER,
  };
}
