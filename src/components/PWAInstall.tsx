import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="w-full min-h-[48px] flex items-center justify-center gap-2.5 rounded-xl bg-[#D4AF37] text-[#061912] px-4 py-3 text-base font-bold shadow-md active:scale-[0.98] transition-transform cursor-pointer"
      >
        <Download className="w-5 h-5 shrink-0" />
        <span>App Install Korun</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#123829] text-[#E5C158] px-4 py-2.5 text-sm font-semibold hover:bg-[#174634] transition-colors cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Home Screen-e Add Korun</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0D2C20] border border-[#D4AF37]/30 p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-[#F4F7F5]">App Install Guide</h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#9BB5A8] hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {isIOS ? (
              <p className="mt-3 text-sm leading-relaxed text-[#CDE0D6]">
                1. Safari-r niche <strong className="text-[#E5C158]">Share</strong> button-e tap korun.
                <br />
                2. Niche scroll kore <strong className="text-[#E5C158]">Add to Home Screen</strong> select korun.
              </p>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-[#CDE0D6]">
                Browser menu (⋮) open kore <strong className="text-[#E5C158]">Install app</strong> ba{' '}
                <strong className="text-[#E5C158]">Add to Home screen</strong>-e tap korun. Offline-eo kaj korbe.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#D4AF37] text-[#061912] font-bold text-sm cursor-pointer"
            >
              Bujhechi
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:w-auto z-40 flex items-center justify-center gap-2 rounded-xl bg-[#123829] border border-[#D4AF37]/40 px-3.5 py-2 text-xs font-semibold text-[#E5C158] shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Offline Mode — Sob hisab phone-e save hochhe</span>
    </div>
  );
};

export const AppUpdateButton: React.FC = () => {
  const [updating, setUpdating] = useState(false);

  const handleUpdate = async () => {
    setUpdating(true);
    try {
      // Only update service worker & static asset caches; NEVER touch localStorage or IndexedDB
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Ignore network/cache errors and still reload cleanly
    }
    window.location.reload();
  };

  return (
    <button
      type="button"
      onClick={handleUpdate}
      disabled={updating}
      className="w-full min-h-[42px] flex items-center justify-center gap-2 rounded-xl border border-emerald-700/70 bg-[#0D2C20] text-[#CBE0D5] px-4 py-2 text-xs font-bold hover:border-[#D4AF37]/50 hover:text-[#E5C158] transition-colors cursor-pointer disabled:opacity-60"
    >
      <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${updating ? 'animate-spin' : ''}`} />
      <span>{updating ? 'Update hochhe...' : 'App Update Korun (Data Thakbe)'}</span>
    </button>
  );
};
