import { useCallback, useEffect, useState } from 'react';
import { resumeData } from '../data/resumeData';

const IS_LOCAL_OWNER = import.meta.env.DEV;

function buildStaticUrl(certId, updatedAt, fallbackUrl) {
  if (fallbackUrl) return fallbackUrl;
  const suffix = updatedAt ? `?v=${encodeURIComponent(updatedAt)}` : '';
  return `/certificates/${certId}.pdf${suffix}`;
}

export function useCertificatePdfs() {
  const [certFiles, setCertFiles] = useState({});
  const [passcode, setPasscode] = useState('');
  const [unlocked, setUnlocked] = useState(IS_LOCAL_OWNER);
  const [busyCertId, setBusyCertId] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [cloudConfig, setCloudConfig] = useState({
    blobConfigured: false,
    passcodeConfigured: false,
    apiAvailable: false,
  });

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
                url: buildStaticUrl(cert.id, entry.updatedAt, cert.fileUrl),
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

    let blobMap = {};
    try {
      const apiRes = await fetch('/api/certificates', { cache: 'no-store' });
      const apiType = apiRes.headers.get('content-type') || '';
      if (apiRes.ok && apiType.includes('application/json')) {
        const apiData = await apiRes.json();
        setCloudConfig({
          blobConfigured: Boolean(apiData.blobConfigured),
          passcodeConfigured: Boolean(apiData.passcodeConfigured),
          apiAvailable: true,
        });
        if (apiData.source === 'blob' && apiData.certificates) {
          blobMap = apiData.certificates;
        }
      }
    } catch {
      // Fall back to static files in public/certificates/
    }

    const next = {};
    await Promise.all(
      certs.map(async (cert) => {
        const blobEntry = blobMap[cert.id];
        if (blobEntry?.status === 'removed') {
          return;
        }
        if (blobEntry?.exists) {
          next[cert.id] = {
            exists: true,
            fileName: blobEntry.fileName,
            sizeBytes: blobEntry.sizeBytes,
            updatedAt: blobEntry.updatedAt,
            url: blobEntry.url,
          };
          return;
        }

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

  const verifyPasscode = async (enteredPasscode) => {
    setVerifying(true);
    try {
      const res = await fetch('/api/certificates', {
        method: 'POST',
        headers: {
          'X-Owner-Action': 'verify',
          'X-Owner-Passcode': enteredPasscode,
        },
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await res.json() : {};
      if (!res.ok) {
        throw new Error(data.error || 'Could not verify owner passcode.');
      }
      setPasscode(enteredPasscode);
      setUnlocked(true);
      return true;
    } finally {
      setVerifying(false);
    }
  };

  const uploadCertificatePdf = async (certId, file) => {
    setBusyCertId(certId);
    try {
      const buffer = await file.arrayBuffer();
      const endpoint = IS_LOCAL_OWNER
        ? `/__owner/certificates/${certId}`
        : `/api/certificates?id=${encodeURIComponent(certId)}`;
      const headers = {
        'Content-Type': 'application/pdf',
        'X-Certificate-Filename': file.name,
      };
      if (!IS_LOCAL_OWNER) {
        headers['X-Owner-Passcode'] = passcode;
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: buffer,
      });
      const data = await res.json().catch(() => ({}));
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
          url: IS_LOCAL_OWNER ? buildStaticUrl(certId, data.updatedAt) : data.url,
        },
      }));
      return data;
    } finally {
      setBusyCertId(null);
    }
  };

  const removeCertificatePdf = async (certId) => {
    setBusyCertId(certId);
    try {
      const endpoint = IS_LOCAL_OWNER
        ? `/__owner/certificates/${certId}`
        : `/api/certificates?id=${encodeURIComponent(certId)}`;
      const headers = IS_LOCAL_OWNER ? {} : { 'X-Owner-Passcode': passcode };
      const res = await fetch(endpoint, { method: 'DELETE', headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to remove certificate PDF.');
      }
      setCertFiles((prev) => {
        const copy = { ...prev };
        delete copy[certId];
        return copy;
      });
      return data;
    } finally {
      setBusyCertId(null);
    }
  };

  const lock = () => {
    setUnlocked(false);
    setPasscode('');
  };

  return {
    certFiles,
    isLocalOwner: IS_LOCAL_OWNER,
    unlocked,
    verifying,
    busyCertId,
    cloudConfig,
    verifyPasscode,
    uploadCertificatePdf,
    removeCertificatePdf,
    lock,
  };
}
