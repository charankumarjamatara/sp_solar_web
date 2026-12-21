import type { FC } from 'react';
import { cn } from '../../utils/cn';

interface BrandLogoProps {
  className?: string;
  collapsed?: boolean;
  /** Use light text on dark backgrounds (e.g., Login hero panel) */
  tone?: 'dark' | 'light';
  subtitle?: string;
}

export const BrandLogo: FC<BrandLogoProps> = ({
  className,
  collapsed = false,
  tone = 'dark',
  subtitle = 'Admin Panel',
}) => {
  const emblem = (
    <div
      className={cn(
        'rounded-full bg-[#001735] flex items-center justify-center shrink-0 overflow-hidden ring-1',
        tone === 'light' ? 'ring-white/20 w-10 h-10' : 'ring-[#001735]/10 w-9 h-9'
      )}
    >
      <img
        src="/sp_solar_logo.png"
        alt="SP Solar Solutions"
        className="w-full h-full object-cover scale-110"
      />
    </div>
  );

  if (collapsed) {
    return (
      <div className={cn('flex items-center justify-center select-none', className)}>
        {emblem}
      </div>
    );
  }

  return (
    <div className={cn('flex items-center gap-2.5 select-none min-w-0', className)}>
      {emblem}
      <div className="flex flex-col text-left min-w-0">
        <span
          className={cn(
            'text-[14px] font-bold tracking-tight leading-tight truncate',
            tone === 'light' ? 'text-white' : 'text-[#001735]'
          )}
        >
          SP Solar Solutions
        </span>
        <span
          className={cn(
            'text-[11px] font-medium leading-tight truncate',
            tone === 'light' ? 'text-[#E4E7EC]/75' : 'text-[#667085]'
          )}
        >
          {subtitle}
        </span>
      </div>
    </div>
  );
};
