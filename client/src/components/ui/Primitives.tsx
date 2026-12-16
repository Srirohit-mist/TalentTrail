import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export const BadgePill: React.FC<{
  children: React.ReactNode;
  tone?: 'violet' | 'cyan' | 'pink' | 'emerald' | 'amber' | 'red' | 'slate';
  className?: string;
}> = ({ children, tone = 'violet', className }) => {
  const tones = {
    violet: 'bg-[#C6F35A] text-[#1B1433]',
    cyan: 'bg-[#5CC8FF] text-[#1B1433]',
    pink: 'bg-[#FF5EA8] text-[#1B1433]',
    emerald: 'bg-[#5BE3B0] text-[#1B1433]',
    amber: 'bg-[#FFCB3D] text-[#1B1433]',
    red: 'bg-[#FF4D5E] text-white',
    slate: 'bg-white text-[#1B1433]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border-2 border-[#1B1433] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] shadow-[2px_2px_0_#1B1433]',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
};

export const CircularRing: React.FC<{
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  color?: string;
}> = ({ value, size = 104, strokeWidth = 8, label, sublabel, color = '#6C47FF' }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="rgba(27,20,51,0.12)"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="transparent"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.0, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-extrabold">{clamped}%</span>
        </div>
      </div>
      {label && <div className="text-center text-xs font-semibold tracking-wide">{label}</div>}
      {sublabel && <div className="text-center text-[11px] text-slate-500">{sublabel}</div>}
    </div>
  );
};

export const InputField: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { label?: string }
> = ({ label, className, ...props }) => (
  <div className="space-y-1.5">
    {label && (
      <label className="block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
        {label}
      </label>
    )}
    <input
      className={cn(
        'field-control w-full rounded-[14px] px-3.5 py-2.5 text-sm transition-colors',
        className
      )}
      {...props}
    />
  </div>
);
