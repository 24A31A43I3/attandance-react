import React, { useEffect, useState } from 'react';

export default function PwaInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (isStandalone) return undefined;

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  if (!deferredPrompt) return null;

  const handleInstall = async () => {
    deferredPrompt.prompt();
    await deferredPrompt.userChoice.catch(() => null);
    setDeferredPrompt(null);
  };

  return (
    <button
      id="pwaInstallBtn"
      type="button"
      className="btn btn-primary btn-sm shadow d-flex align-items-center gap-2"
      style={{
        position: 'fixed',
        bottom: '16px',
        right: '16px',
        zIndex: 1060,
        borderRadius: '999px',
        padding: '8px 16px',
      }}
      onClick={handleInstall}
    >
      <i className="bi bi-download" />
      <span>Install App</span>
    </button>
  );
}
