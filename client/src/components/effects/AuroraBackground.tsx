import React from 'react';
import { useAppStore } from '@/store/useAppStore';

/**
 * Sunny Harbour Pop backdrop: cream paper, soft dotted grid,
 * a slow sun in the corner and two paint blobs.
 */
export const AuroraBackground: React.FC = () => {
  const effectsEnabled = useAppStore((s) => s.effectsEnabled);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {/* Dotted paper grid */}
      <div
        className="absolute inset-0"
        style={{
          opacity: 0.5,
          backgroundImage: 'radial-gradient(rgba(27, 20, 51, 0.16) 1.2px, transparent 1.2px)',
          backgroundSize: '26px 26px',
        }}
      />

      {effectsEnabled && (
        <>
          {/* Sun with rays */}
          <div className="absolute -right-24 -top-24 h-[340px] w-[340px] sm:h-[460px] sm:w-[460px]">
            <div
              className="absolute inset-0 rounded-full animate-spin-slow"
              style={{
                background:
                  'repeating-conic-gradient(from 0deg, rgba(255,203,61,0.42) 0deg 9deg, transparent 9deg 22deg)',
                maskImage: 'radial-gradient(circle, transparent 42%, #000 43%)',
                WebkitMaskImage: 'radial-gradient(circle, transparent 42%, #000 43%)',
              }}
            />
            <div className="absolute inset-[22%] rounded-full border-[3px] border-[#1B1433] bg-[#FFCB3D] shadow-[6px_6px_0_#1B1433]" />
          </div>

          {/* Paint blobs */}
          <div
            className="absolute -left-32 top-[38%] h-[420px] w-[420px] rounded-full blur-[110px]"
            style={{ background: 'radial-gradient(circle, rgba(255,94,168,0.35), transparent 68%)' }}
          />
          <div
            className="absolute -right-24 bottom-[-12%] h-[460px] w-[460px] rounded-full blur-[120px]"
            style={{ background: 'radial-gradient(circle, rgba(92,200,255,0.4), transparent 68%)' }}
          />
          <div
            className="absolute left-[22%] bottom-[-18%] h-[380px] w-[380px] rounded-full blur-[120px]"
            style={{ background: 'radial-gradient(circle, rgba(198,243,90,0.38), transparent 68%)' }}
          />
        </>
      )}

      {/* Paper grain */}
      <div
        className="absolute inset-0 mix-blend-multiply"
        style={{
          opacity: 0.05,
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
};
