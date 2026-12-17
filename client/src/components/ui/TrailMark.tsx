import React from 'react';
import { Route } from 'lucide-react';

type TrailMarkProps = {
  size?: 'sm' | 'md' | 'lg';
  inverse?: boolean;
  className?: string;
};

/** A compact brand mark: a student's route, ending in a clear destination. */
export const TrailMark: React.FC<TrailMarkProps> = ({ size = 'md', inverse = false, className = '' }) => {
  const sizes = {
    sm: 'h-9 w-9 rounded-[11px] shadow-[2px_2px_0_#1B1433]',
    md: 'h-10 w-10 rounded-[12px] shadow-[3px_3px_0_#1B1433]',
    lg: 'h-16 w-16 rounded-[20px] shadow-[5px_5px_0_#1B1433]',
  };
  const iconSizes = { sm: 'h-[18px] w-[18px]', md: 'h-5 w-5', lg: 'h-8 w-8' };

  return (
    <div
      aria-hidden="true"
      className={`relative flex shrink-0 -rotate-3 items-center justify-center border-[2.5px] ${
        inverse ? 'border-white bg-[#FFCB3D] shadow-[3px_3px_0_#fff]' : 'border-[#1B1433] bg-[#FFCB3D]'
      } ${sizes[size]} ${className}`}
    >
      <Route className={`${iconSizes[size]} text-[#1B1433]`} strokeWidth={2.7} />
      <span className="absolute right-[17%] top-[17%] h-[22%] w-[22%] rounded-full border-2 border-[#1B1433] bg-[#FF5EA8]" />
    </div>
  );
};
