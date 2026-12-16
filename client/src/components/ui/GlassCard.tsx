import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

interface GlassCardProps extends HTMLMotionProps<'div'> {
  hoverGlow?: boolean;
  neumorphic?: boolean;
  children: React.ReactNode;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  className,
  hoverGlow = true,
  neumorphic = false,
  children,
  ...props
}) => {
  return (
    <motion.div
      whileHover={hoverGlow ? { y: -3, x: -2, transition: { duration: 0.18 } } : undefined}
      className={cn(
        'glass-card rounded-[22px] p-5 transition-shadow duration-200',
        hoverGlow && 'hover:shadow-[8px_8px_0_#1B1433]',
        neumorphic && 'neu-surface',
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
};
