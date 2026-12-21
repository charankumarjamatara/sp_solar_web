import React from 'react';
import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => {
  return (
    <div
      className={cn(
        'w-full py-14 px-6 flex flex-col items-center justify-center text-center bg-white border border-dashed border-[#E4E7EC] rounded-xl',
        className
      )}
    >
      <div className="w-12 h-12 rounded-full bg-[#F7F8FA] border border-[#E4E7EC] flex items-center justify-center text-[#667085] mb-3">
        {icon || <Inbox className="w-6 h-6 text-[#98A2B3]" />}
      </div>
      <h3 className="text-sm font-semibold text-[#172033] mb-1">{title}</h3>
      <p className="text-xs text-[#667085] max-w-sm mb-5">{description}</p>
      {action && <div>{action}</div>}
    </div>
  );
};
