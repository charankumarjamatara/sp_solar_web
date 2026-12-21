import React from 'react';
import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type BadgeVariant = 'neutral' | 'gold' | 'navy' | 'success' | 'warning' | 'danger' | 'info';
export type BadgeSize = 'sm' | 'md';

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  icon,
  className,
}) => {
  const sizeStyles: Record<BadgeSize, string> = {
    sm: 'text-[11px] px-2.5 py-1 gap-1 font-semibold',
    md: 'text-xs px-3 py-1 gap-1.5 font-semibold',
  };

  const variantStyles: Record<BadgeVariant, string> = {
    gold: 'bg-[#FFF8EB] text-[#9A6B16] border border-[#F2C66D]/70',
    navy: 'bg-[#001735] text-white border border-[#001735]',
    neutral: 'bg-[#F2F4F7] text-[#344054] border border-[#E4E7EC]',
    success: 'bg-[#ECFDF3] text-[#15803D] border border-[#BBF7D0]',
    warning: 'bg-[#FFF8EB] text-[#9A6B16] border border-[#FDE68A]',
    danger: 'bg-[#FEF3F2] text-[#B91C1C] border border-[#FECACA]',
    info: 'bg-[#EFF8FF] text-[#0369A1] border border-[#BAE6FD]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full whitespace-nowrap leading-none transition-colors',
        sizeStyles[size],
        variantStyles[variant],
        className
      )}
    >
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      {children}
    </span>
  );
};
