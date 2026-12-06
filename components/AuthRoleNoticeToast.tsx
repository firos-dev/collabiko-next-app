import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Building2, Sparkles, X, ArrowRight, ShieldCheck } from 'lucide-react';
import {
  RoleMismatchNotice,
  popRoleMismatchNotice,
  ROLE_MISMATCH_EVENT,
} from '../src/api/auth-storage';

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    // Gentle uplifting two-tone chime (F#5 -> B5)
    osc.frequency.setValueAtTime(739.99, now);
    osc.frequency.exponentialRampToValueAtTime(987.77, now + 0.12);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.35);
  } catch {
    /* ignore audio autoplay restrictions */
  }
}

export function AuthRoleNoticeToast() {
  const [notice, setNotice] = useState<RoleMismatchNotice | null>(null);
  const timerRef = useRef<number | null>(null);

  const checkNotice = useCallback(() => {
    const pending = popRoleMismatchNotice();
    if (pending) {
      setNotice(pending);
      playGentleChime();

      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
      // Auto-dismiss after 6.5 seconds
      timerRef.current = window.setTimeout(() => {
        setNotice(null);
      }, 6500);
    }
  }, []);

  useEffect(() => {
    // Check immediately on mount
    checkNotice();

    // Also check on popstate navigation (e.g. History push from AuthPage)
    const handlePopState = () => {
      // Small delay to ensure sessionStorage write is complete
      setTimeout(checkNotice, 50);
    };

    // Custom event listener for instant notification dispatch
    const handleCustomEvent = (e: Event) => {
      const customEvent = e as CustomEvent<RoleMismatchNotice>;
      if (customEvent.detail) {
        // Clear from storage as well so it doesn't double-fire
        popRoleMismatchNotice();
        setNotice(customEvent.detail);
        playGentleChime();

        if (timerRef.current) {
          window.clearTimeout(timerRef.current);
        }
        timerRef.current = window.setTimeout(() => {
          setNotice(null);
        }, 6500);
      } else {
        checkNotice();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener(ROLE_MISMATCH_EVENT, handleCustomEvent);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener(ROLE_MISMATCH_EVENT, handleCustomEvent);
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [checkNotice]);

  const handleDismiss = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    setNotice(null);
  };

  const isBrand = notice?.actualRole === 'brand';

  return (
    <div
      className="fixed top-5 right-5 z-[1200] max-w-sm sm:max-w-md w-full pointer-events-none px-4 sm:px-0"
      role="region"
      aria-label="Account role notice"
    >
      <AnimatePresence>
        {notice && (
          <motion.div
            key={notice.actualRole}
            initial={{ opacity: 0, y: -24, scale: 0.94, x: 20 }}
            animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
            exit={{ opacity: 0, y: -16, scale: 0.92, transition: { duration: 0.25, ease: 'easeOut' } }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="pointer-events-auto w-full bg-[rgb(var(--color-surface))] text-[rgb(var(--color-text-primary))] rounded-2xl shadow-2xl border border-[rgb(var(--color-border-light))] overflow-hidden backdrop-blur-2xl ring-1 ring-black/5 dark:ring-white/10"
          >
            {/* Top Accent Gradient Bar */}
            <div
              className={`h-1.5 w-full ${
                isBrand
                  ? 'bg-gradient-to-r from-purple-600 via-pink-500 to-orange-500 animate-pulse'
                  : 'bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600 animate-pulse'
              }`}
            />

            <div className="p-4 sm:p-5">
              <div className="flex items-start gap-3.5">
                {/* Icon Badge */}
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg ${
                    isBrand
                      ? 'bg-gradient-to-br from-purple-600 via-pink-600 to-orange-500 text-white shadow-purple-500/25 ring-2 ring-purple-400/20'
                      : 'bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white shadow-blue-500/25 ring-2 ring-blue-400/20'
                  }`}
                >
                  {isBrand ? (
                    <Building2 className="w-6 h-6" />
                  ) : (
                    <Sparkles className="w-6 h-6" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm ${
                          isBrand
                            ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300 border border-purple-200/50 dark:border-purple-800/50'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-200/50 dark:border-blue-800/50'
                        }`}
                      >
                        {isBrand ? 'Brand Account' : 'Influencer Account'}
                      </span>
                      <span className="text-xs text-[rgb(var(--color-text-tertiary))] font-medium flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-emerald-500" />
                        Verified
                      </span>
                    </div>

                    <button
                      onClick={handleDismiss}
                      className="p-1 -mr-1 text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-primary))] hover:bg-[rgb(var(--color-background-secondary))] rounded-lg transition-colors"
                      aria-label="Dismiss notice"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <h4 className="text-sm font-bold text-[rgb(var(--color-text-primary))] mt-2 flex items-center gap-1.5">
                    {isBrand ? 'You are logged in as Brand' : 'You are logged in as Influencer'}
                  </h4>

                  <p className="text-xs text-[rgb(var(--color-text-secondary))] mt-1 leading-relaxed">
                    {isBrand
                      ? 'You signed in from the Influencer tab, but your account is registered as a Brand. Redirected to your Brand Dashboard.'
                      : 'You signed in from the Brand tab, but your account is registered as an Influencer. Redirected to your Influencer Dashboard.'}
                  </p>

                  {/* Action / Dismiss button */}
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[11px] text-[rgb(var(--color-text-tertiary))]">
                      Auto-dismissing in a moment
                    </span>
                    <button
                      onClick={handleDismiss}
                      className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-lg text-white transition-all shadow-sm ${
                        isBrand
                          ? 'bg-purple-600 hover:bg-purple-700 shadow-purple-600/20'
                          : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
                      }`}
                    >
                      <span>Got it</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Subtle Progress Bar */}
            <motion.div
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: 6.5, ease: 'linear' }}
              className={`h-0.5 origin-left w-full ${
                isBrand ? 'bg-purple-500/60' : 'bg-blue-500/60'
              }`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
