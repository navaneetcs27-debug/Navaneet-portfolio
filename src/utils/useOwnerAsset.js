import { useEffect, useState } from 'react';

const IS_LOCAL_OWNER = import.meta.env.DEV;

export function useOwnerAsset({
  devEndpoint,
  apiEndpoint,
  staticUrl,
  staticMetaUrl,
  expectedMimePrefix,
  defaultFileName,
  filenameHeader,
  externalUrl = '',
  visible = true,
  assetLabel = 'file',
}) {
  const [loading, setLoading] = useState(true);
  const [asset, setAsset] = useState({
    exists: false,
    fileName: defaultFileName,
    sizeBytes: 0,
    updatedAt: '',
    url: '',
  });
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [passcode, setPasscode] = useState('');
  const [unlocked, setUnlocked] = useState(IS_LOCAL_OWNER);
  const [cloudConfig, setCloudConfig] = useState({
    blobConfigured: false,
    passcodeConfigured: false,
    apiAvailable: false,
  });

  useEffect(() => {
    let active = true;

    async function loadStaticFallback() {
      if (!visible) {
        if (active) setLoading(false);
        return;
      }

      try {
        const headRes = await fetch(staticUrl, { method: 'HEAD' });
        const contentType = headRes.headers.get('content-type') || '';
        if (!headRes.ok || !contentType.startsWith(expectedMimePrefix)) {
          if (active) setLoading(false);
          return;
        }

        let meta = {};
        if (staticMetaUrl) {
          try {
            const metaRes = await fetch(staticMetaUrl);
            if (
              metaRes.ok &&
              (metaRes.headers.get('content-type') || '').includes('application/json')
            ) {
              meta = await metaRes.json();
            }
          } catch {
            meta = {};
          }
        }

        if (active) {
          setAsset({
            exists: true,
            fileName: meta.fileName || defaultFileName,
            sizeBytes: meta.sizeBytes || Number(headRes.headers.get('content-length')) || 0,
            updatedAt: meta.updatedAt || '',
            url: staticUrl,
          });
          setLoading(false);
        }
      } catch {
        if (active) setLoading(false);
      }
    }

    async function load() {
      if (externalUrl && visible) {
        if (active) {
          setAsset({
            exists: true,
            fileName: defaultFileName,
            sizeBytes: 0,
            updatedAt: '',
            url: externalUrl,
          });
          setLoading(false);
        }
        return;
      }

      if (IS_LOCAL_OWNER) {
        try {
          const res = await fetch(devEndpoint);
          const data = await res.json();
          if (active) {
            setAsset({
              exists: Boolean(data.exists),
              fileName: data.fileName || defaultFileName,
              sizeBytes: data.sizeBytes || 0,
              updatedAt: data.updatedAt || '',
              url: data.exists ? `${staticUrl}?v=${encodeURIComponent(data.updatedAt || Date.now())}` : '',
            });
            setLoading(false);
          }
          return;
        } catch {
          // Fall through to static check
        }
      }

      try {
        const apiRes = await fetch(apiEndpoint, { cache: 'no-store' });
        const apiType = apiRes.headers.get('content-type') || '';
        if (apiRes.ok && apiType.includes('application/json')) {
          const apiData = await apiRes.json();
          if (active) {
            setCloudConfig({
              blobConfigured: Boolean(apiData.blobConfigured),
              passcodeConfigured: Boolean(apiData.passcodeConfigured),
              apiAvailable: true,
            });
          }

          if (apiData.source === 'blob') {
            if (active) {
              setAsset({
                exists: Boolean(apiData.exists),
                fileName: apiData.fileName || defaultFileName,
                sizeBytes: apiData.sizeBytes || 0,
                updatedAt: apiData.updatedAt || '',
                url: apiData.exists ? apiData.url : '',
              });
              setLoading(false);
            }
            return;
          }
        }
      } catch {
        // Fallback to static asset in public/
      }

      await loadStaticFallback();
    }

    load();
    return () => {
      active = false;
    };
  }, [apiEndpoint, defaultFileName, devEndpoint, expectedMimePrefix, externalUrl, staticMetaUrl, staticUrl, visible]);

  const verifyPasscode = async (e) => {
    e.preventDefault();
    if (!passcode.trim()) return;

    setBusy(true);
    setFeedback({ type: '', text: '' });

    try {
      const res = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'X-Owner-Action': 'verify',
          'X-Owner-Passcode': passcode,
        },
      });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await res.json() : {};

      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || 'Could not verify owner passcode on the server.',
        });
        return;
      }

      setUnlocked(true);
      setFeedback({ type: 'success', text: 'Owner mode unlocked.' });
    } catch {
      setFeedback({ type: 'error', text: 'Network error while verifying passcode.' });
    } finally {
      setBusy(false);
    }
  };

  const uploadFile = async (file) => {
    setBusy(true);
    setFeedback({ type: '', text: '' });

    try {
      const buffer = await file.arrayBuffer();
      const endpoint = IS_LOCAL_OWNER ? devEndpoint : apiEndpoint;
      const headers = {
        'Content-Type': file.type || 'application/octet-stream',
        [filenameHeader]: file.name,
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
        setFeedback({ type: 'error', text: data.error || `Failed to save ${assetLabel}.` });
        return false;
      }

      setAsset({
        exists: true,
        fileName: data.fileName || defaultFileName,
        sizeBytes: data.sizeBytes || 0,
        updatedAt: data.updatedAt || '',
        url: IS_LOCAL_OWNER
          ? `${staticUrl}?v=${encodeURIComponent(data.updatedAt || Date.now())}`
          : data.url,
      });
      setFeedback({
        type: 'success',
        text: IS_LOCAL_OWNER
          ? `Saved "${data.fileName}" locally. Commit & push to publish live.`
          : `Updated live ${assetLabel} "${data.fileName}".`,
      });
      return true;
    } catch {
      setFeedback({ type: 'error', text: `Could not upload ${assetLabel}.` });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const removeFile = async () => {
    setBusy(true);
    setFeedback({ type: '', text: '' });

    try {
      const endpoint = IS_LOCAL_OWNER ? devEndpoint : apiEndpoint;
      const headers = IS_LOCAL_OWNER ? {} : { 'X-Owner-Passcode': passcode };
      const res = await fetch(endpoint, { method: 'DELETE', headers });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || `Failed to remove ${assetLabel}.` });
        return false;
      }

      setAsset({
        exists: false,
        fileName: defaultFileName,
        sizeBytes: 0,
        updatedAt: '',
        url: '',
      });
      setFeedback({
        type: 'success',
        text: IS_LOCAL_OWNER
          ? `Removed local ${assetLabel}. Commit & push to update live.`
          : `Removed ${assetLabel} from live site.`,
      });
      return true;
    } catch {
      setFeedback({ type: 'error', text: `Could not remove ${assetLabel}.` });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const lock = () => {
    setUnlocked(false);
    setPasscode('');
    setFeedback({ type: '', text: '' });
  };

  return {
    isLocalOwner: IS_LOCAL_OWNER,
    loading,
    asset,
    busy,
    feedback,
    setFeedback,
    passcode,
    setPasscode,
    unlocked,
    setUnlocked,
    cloudConfig,
    verifyPasscode,
    uploadFile,
    removeFile,
    lock,
  };
}
