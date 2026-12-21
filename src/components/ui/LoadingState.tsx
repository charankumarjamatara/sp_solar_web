import React from 'react';
import { cn } from '../../utils/cn';

export interface LoadingStateProps {
  message?: string;
  subtext?: string;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Loading operational data...',
  subtext = 'Please wait while records are fetched',
  className,
}) => {
  return (
    <div
      className={cn(
        'w-full py-16 px-4 flex flex-col items-center justify-center text-center',
        className
      )}
    >
      <div className="relative mb-4">
        {/* Subtle glowing ring in gold */}
        <div className="w-10 h-10 border-3 border-[#E4E7EC] border-t-[#DDA746] rounded-full animate-spin" />
      </div>
      <p className="text-sm font-semibold text-[#172033]">{message}</p>
      {subtext && <p className="text-xs text-[#667085] mt-1">{subtext}</p>}
    </div>
  );
};
