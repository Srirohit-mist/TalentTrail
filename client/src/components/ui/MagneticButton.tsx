import React, { useRef, useState } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'ripple-effect inline-flex items-center justify-center gap-2.5 rounded-full border-[2.5px] border-[#1B1433] font-bold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFCB3D] disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer active:translate-x-[4px] active:translate-y-[4px] active:shadow-[1px_1px_0_#1B1433]',
  {
    variants: {
      variant: {
        primary:
          'bg-[#6C47FF] text-white hover:bg-[#4B2BD6] shadow-[5px_5px_0_#1B1433] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#1B1433]',
        secondary:
          'bg-white text-[#1B1433] hover:bg-[#FFCB3D] shadow-[5px_5px_0_#1B1433] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#1B1433]',
        accent:
          'bg-[#FF5EA8] text-[#1B1433] hover:bg-[#FF7AB9] shadow-[5px_5px_0_#1B1433] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#1B1433]',
        outline:
          'bg-[#C6F35A] text-[#1B1433] hover:bg-[#D4FF70] shadow-[5px_5px_0_#1B1433] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#1B1433]',
        ghost:
          'border-transparent bg-transparent text-[#4A4363] hover:bg-[#1B1433]/[0.06] hover:text-[#1B1433] active:translate-x-0 active:translate-y-0 active:shadow-none',
        danger:
          'bg-[#FF4D5E] text-white hover:bg-[#E8364B] shadow-[5px_5px_0_#1B1433] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#1B1433]',
      },
      size: {
        sm: 'px-4 py-2 text-[13px] shadow-[3px_3px_0_#1B1433] hover:shadow-[5px_5px_0_#1B1433] [&:active]:shadow-[1px_1px_0_#1B1433]',
        md: 'px-5 py-2.5 text-sm',
        lg: 'px-7 py-3.5 text-base',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  magnetic?: boolean;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  className,
  variant,
  size,
  magnetic = true,
  onClick,
  children,
  ...props
}) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!magnetic || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 6;
    setOffset({ x, y });
  };

  const handleMouseLeave = () => setOffset({ x: 0, y: 0 });

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (btnRef.current) {
      const circle = document.createElement('span');
      const diameter = Math.max(btnRef.current.clientWidth, btnRef.current.clientHeight);
      const radius = diameter / 2;
      const rect = btnRef.current.getBoundingClientRect();
      circle.style.width = circle.style.height = `${diameter}px`;
      circle.style.left = `${e.clientX - rect.left - radius}px`;
      circle.style.top = `${e.clientY - rect.top - radius}px`;
      circle.classList.add('ripple-span');
      const existing = btnRef.current.getElementsByClassName('ripple-span')[0];
      if (existing) existing.remove();
      btnRef.current.appendChild(circle);
    }
    onClick?.(e);
  };

  return (
    <button
      ref={btnRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`, ...props.style }}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {children}
    </button>
  );
};
