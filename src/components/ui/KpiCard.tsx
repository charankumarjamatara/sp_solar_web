import type { FC, ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { Card } from './Card';

export interface KpiCardProps {
  title: string;
  value: string | number;
  icon?: ReactNode;
  subtitle?: string;
  trend?: {
    value: string;
    isPositive?: boolean;
    label?: string;
  };
  accentColor?: 'gold' | 'navy' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}

const ACCENT_STYLES: Record<
  NonNullable<KpiCardProps['accentColor']>,
  { iconBg: string; valueColor: string }
> = {
  navy: {
    iconBg: 'bg-[#001735]/[0.06] text-[#001735]',
    valueColor: 'text-[#001735]',
  },
  gold: {
    iconBg: 'bg-[#FFF6E0] text-[#B8841E]',
    valueColor: 'text-[#B8841E]',
  },
  success: {
    iconBg: 'bg-[#ECFDF3] text-[#15803D]',
    valueColor: 'text-[#15803D]',
  },
  warning: {
    iconBg: 'bg-[#FFF8EB] text-[#B45309]',
    valueColor: 'text-[#B45309]',
  },
  danger: {
    iconBg: 'bg-[#FEF3F2] text-[#C81E1E]',
    valueColor: 'text-[#C81E1E]',
  },
  info: {
    iconBg: 'bg-[#EFF8FF] text-[#0369A1]',
    valueColor: 'text-[#0369A1]',
  },
};

export const KpiCard: FC<KpiCardProps> = ({
  title,
  value,
  icon,
  subtitle,
  trend,
  accentColor = 'navy',
  className,
}) => {
  const accent = ACCENT_STYLES[accentColor];

  return (
    <Card
      className={cn(
        'p-5 flex flex-col justify-between transition-shadow hover:shadow-[0_4px_16px_rgba(0,23,53,0.07)]',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium text-[#667085]">
          {title}
        </span>
        {icon && (
          <div
            className={cn(
              'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
              accent.iconBg
            )}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="mt-3">
        <div className={cn('text-3xl font-bold tracking-tight leading-none', accent.valueColor)}>
          {value}
        </div>
        {subtitle && (
          <p className="text-xs text-[#667085] mt-2 line-clamp-1">{subtitle}</p>
        )}
        {trend && (
          <div className="flex items-center gap-1.5 mt-1.5 text-xs font-medium">
            <span
              className={cn(
                'font-semibold',
                trend.isPositive ? 'text-[#15803D]' : 'text-[#C81E1E]'
              )}
            >
              {trend.value}
            </span>
            {trend.label && <span className="text-[#667085]">{trend.label}</span>}
          </div>
        )}
      </div>
    </Card>
  );
};
