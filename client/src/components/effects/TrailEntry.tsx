import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';

const ENTRY_STORAGE_KEY = 'talenttrail-entry-seen-v1';

/**
 * A tiny, once-per-browser-session opening cue. It is deliberately isolated
 * from routes, data loading and the rest of the interface so it cannot delay
 * authentication or interfere with navigation.
 */
export const TrailEntry: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.sessionStorage.getItem(ENTRY_STORAGE_KEY);
  });

  const finish = () => {
    window.sessionStorage.setItem(ENTRY_STORAGE_KEY, 'true');
    setVisible(false);
  };

  useEffect(() => {
    if (!visible) return;
    if (reduceMotion) {
      finish();
      return;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(finish, 1450);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = originalOverflow;
    };
  }, [visible, reduceMotion]);

  return (
    <AnimatePresence>
      {visible && !reduceMotion && (
        <motion.section
          aria-label="Opening TalentTrail"
          className="fixed inset-0 z-[80] overflow-hidden bg-[#FFF4E4] text-[#1B1433]"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
          <motion.div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1/2 border-r-[2.5px] border-[#1B1433] bg-[#FFCB3D]"
            initial={{ x: 0 }}
            animate={{ x: '-105%' }}
            transition={{ delay: 0.93, duration: 0.48, ease: [0.76, 0, 0.24, 1] }}
          />
          <motion.div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 w-1/2 border-l-[2.5px] border-[#1B1433] bg-[#6C47FF]"
            initial={{ x: 0 }}
            animate={{ x: '105%' }}
            transition={{ delay: 0.93, duration: 0.48, ease: [0.76, 0, 0.24, 1] }}
          />

          <div className="relative mx-auto flex min-h-[100dvh] max-w-5xl items-center justify-center px-5">
            <motion.button
              type="button"
              onClick={finish}
              className="absolute right-5 top-5 rounded-full border-2 border-[#1B1433] bg-[#FFFBF4] px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] shadow-[3px_3px_0_#1B1433] transition-transform hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 sm:right-8 sm:top-8"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.25 }}
            >
              Skip intro
            </motion.button>

            <div className="relative w-full max-w-xl text-center">
              <motion.div
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] border-[2.5px] border-[#1B1433] bg-[#FF5EA8] shadow-[5px_5px_0_#1B1433]"
                initial={{ opacity: 0, rotate: -16, scale: 0.7 }}
                animate={{ opacity: 1, rotate: -6, scale: 1 }}
                transition={{ delay: 0.08, type: 'spring', stiffness: 240, damping: 16 }}
              >
                <Sparkles className="h-8 w-8" strokeWidth={2.4} />
              </motion.div>

              <div className="mt-7 overflow-hidden pb-2">
                <motion.p
                  className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#4B2BD6]"
                  initial={{ y: '120%' }}
                  animate={{ y: 0 }}
                  transition={{ delay: 0.18, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                >
                  TalentTrail India
                </motion.p>
              </div>
              <div className="mt-2 overflow-hidden pb-2">
                <motion.h2
                  className="font-display text-[clamp(2.65rem,9vw,5.7rem)] font-extrabold leading-[0.9] tracking-[-0.065em]"
                  initial={{ y: '115%' }}
                  animate={{ y: 0 }}
                  transition={{ delay: 0.27, duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                >
                  Find your next
                  <span className="relative ml-3 inline-block rounded-lg border-[2.5px] border-[#1B1433] bg-[#C6F35A] px-3 py-1 shadow-[4px_4px_0_#1B1433]">move.</span>
                </motion.h2>
              </div>
              <motion.div
                className="mx-auto mt-7 flex items-center justify-center gap-3 font-mono text-xs font-bold uppercase tracking-[0.13em]"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.52, duration: 0.3 }}
              >
                <span className="h-[2px] w-10 bg-[#1B1433]" />
                Career intelligence, made clear
                <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
              </motion.div>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
};
