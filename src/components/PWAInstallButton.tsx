import { Download, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install Vijay School app"
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-sky-100 bg-[#0E1E33] hover:bg-[#152B47] border border-sky-300/40 hover:border-sky-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-sky-300 shrink-0" />
        <span className="hidden sm:inline">Install App</span>
        <span className="sm:hidden">App</span>
      </button>
    );
  }

  if (isAndroid || isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          aria-label="Install Vijay School app on your phone"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-sky-100 bg-[#0E1E33] hover:bg-[#152B47] border border-sky-300/40 hover:border-sky-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 text-sky-300 shrink-0" />
          <span className="hidden sm:inline">Install App</span>
          <span className="sm:hidden">App</span>
        </button>

        {showGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-app-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-xl bg-[#0C1726] border border-[#284466] p-5 shadow-2xl text-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/pwa-192x192.png"
                    alt="Vijay School app icon"
                    className="w-10 h-10 rounded-lg border border-sky-300/25 shrink-0"
                  />
                  <div>
                    <h3 id="install-app-title" className="text-sm font-semibold text-white">
                      Install Vijay School App
                    </h3>
                    <p className="text-xs text-slate-400">
                      {isIOS ? 'iPhone & iPad (Safari)' : 'Android (Chrome)'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install instructions"
                  className="p-1 text-slate-400 hover:text-white rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-2.5 text-xs text-slate-200 leading-relaxed list-decimal list-inside">
                {isIOS ? (
                  <>
                    <li>
                      Open this portal in <strong>Safari</strong> and tap the{' '}
                      <strong>Share</strong> icon.
                    </li>
                    <li>
                      Scroll down and choose <strong>Add to Home Screen</strong>.
                    </li>
                    <li>
                      Tap <strong>Add</strong> to launch Vijay School full-screen like an app.
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      Open this portal in <strong>Chrome</strong> on your Android phone.
                    </li>
                    <li>
                      Tap the <strong>⋮ Menu</strong> in the top-right corner.
                    </li>
                    <li>
                      Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) to
                      install Vijay School.
                    </li>
                  </>
                )}
              </ol>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full py-2 text-xs font-semibold text-[#060D18] bg-sky-300 hover:bg-sky-200 rounded-lg transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
