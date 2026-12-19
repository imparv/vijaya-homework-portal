import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { playChristmasMelody5s, stopChristmasMelody } from '../utils/christmasMelody';

interface ChristmasMelodyControlProps {
  enabled: boolean;
}

const UNLOCK_EVENTS: Array<keyof WindowEventMap> = [
  'click',
  'touchend',
  'pointerup',
  'keydown',
];

export function ChristmasMelodyControl({ enabled }: ChristmasMelodyControlProps) {
  const [playing, setPlaying] = useState(false);
  const [awaitingGesture, setAwaitingGesture] = useState(false);
  const autoPlayedRef = useRef(false);
  const attemptingRef = useRef(false);
  const cleanupListenersRef = useRef<(() => void) | null>(null);

  const removeUnlockListeners = useCallback(() => {
    if (cleanupListenersRef.current) {
      cleanupListenersRef.current();
      cleanupListenersRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!enabled || autoPlayedRef.current) return;

    let cancelled = false;

    const triggerPlayback = async (): Promise<boolean> => {
      if (cancelled || autoPlayedRef.current || attemptingRef.current) return false;
      attemptingRef.current = true;
      const started = await playChristmasMelody5s(() => {
        if (!cancelled) {
          setPlaying(false);
        }
      });
      attemptingRef.current = false;

      if (cancelled) return false;

      if (started) {
        autoPlayedRef.current = true;
        setPlaying(true);
        setAwaitingGesture(false);
        removeUnlockListeners();
      }
      return started;
    };

    const onFirstUserGesture = () => {
      if (autoPlayedRef.current) {
        removeUnlockListeners();
        return;
      }
      void triggerPlayback();
    };

    const attachUnlockListeners = () => {
      if (cleanupListenersRef.current) return;
      for (const evt of UNLOCK_EVENTS) {
        window.addEventListener(evt, onFirstUserGesture, { capture: true, passive: true });
      }
      cleanupListenersRef.current = () => {
        for (const evt of UNLOCK_EVENTS) {
          window.removeEventListener(evt, onFirstUserGesture, { capture: true });
        }
      };
    };

    // Attempt immediate autoplay as soon as the app opens
    void triggerPlayback().then((started) => {
      if (!started && !cancelled && !autoPlayedRef.current) {
        // Browsers block audio before interaction: keep listeners active until playback actually starts
        setAwaitingGesture(true);
        attachUnlockListeners();
      }
    });

    return () => {
      cancelled = true;
      removeUnlockListeners();
    };
  }, [enabled, removeUnlockListeners]);

  useEffect(() => {
    return () => {
      removeUnlockListeners();
      stopChristmasMelody();
    };
  }, [removeUnlockListeners]);

  if (!enabled) return null;

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    removeUnlockListeners();

    if (playing) {
      autoPlayedRef.current = true;
      setAwaitingGesture(false);
      stopChristmasMelody();
      setPlaying(false);
    } else {
      autoPlayedRef.current = true;
      setAwaitingGesture(false);
      void playChristmasMelody5s(() => setPlaying(false)).then((started) => {
        setPlaying(started);
      });
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={
        playing
          ? 'Stop Christmas melody'
          : awaitingGesture
            ? 'Tap to play 5-second Christmas melody'
            : 'Play 5-second Christmas melody'
      }
      title={
        playing
          ? 'Stop melody'
          : awaitingGesture
            ? 'Tap to play 5s Christmas melody'
            : 'Play 5s Christmas melody'
      }
      className={`fixed bottom-5 left-5 z-40 w-10 h-10 rounded-full bg-[#0C1726]/95 hover:bg-[#132640] border text-sky-200 flex items-center justify-center shadow-[0_6px_20px_rgba(14,165,233,0.28)] backdrop-blur-md transition-colors cursor-pointer ${
        awaitingGesture
          ? 'border-sky-300 ring-2 ring-sky-300/35'
          : 'border-sky-300/40 hover:border-sky-200'
      }`}
    >
      {playing ? (
        <Volume2 className="w-4 h-4 text-sky-200" />
      ) : (
        <VolumeX className={`w-4 h-4 ${awaitingGesture ? 'text-sky-200' : 'text-slate-300'}`} />
      )}
    </button>
  );
}
