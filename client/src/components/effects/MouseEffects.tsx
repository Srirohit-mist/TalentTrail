import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';

export const MouseEffects: React.FC = () => {
  const effectsEnabled = useAppStore((s) => s.effectsEnabled);
  const [pos, setPos] = useState({ x: -200, y: -200 });
  const [trail, setTrail] = useState<{ x: number; y: number; id: number }[]>([]);

  useEffect(() => {
    if (!effectsEnabled) return;
    let raf = 0;
    let idCounter = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setPos({ x: e.clientX, y: e.clientY });
        setTrail((prev) => [...prev.slice(-6), { x: e.clientX, y: e.clientY, id: idCounter++ }]);
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
    };
  }, [effectsEnabled]);

  if (!effectsEnabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 hidden md:block" aria-hidden="true">
      {/* Dynamic Cursor Aura Glow */}
      <div
        className="fixed h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-3xl transition-transform duration-150 ease-out"
        style={{
          left: pos.x,
          top: pos.y,
          background: 'radial-gradient(circle, rgba(255, 94, 168,0.65), rgba(255, 203, 61,0.35), transparent 70%)',
        }}
      />
      {/* Interactive Mouse Trail Dots */}
      {trail.map((pt, idx) => (
        <div
          key={pt.id}
          className="fixed -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            left: pt.x,
            top: pt.y,
            width: `${4 + idx * 1.2}px`,
            height: `${4 + idx * 1.2}px`,
            opacity: (idx + 1) / (trail.length + 2) * 0.45,
            background: idx % 2 === 0 ? '#FFCB3D' : '#FF7B47',
          }}
        />
      ))}
    </div>
  );
};

export const PageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
    exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    className="w-full"
  >
    {children}
  </motion.div>
);

