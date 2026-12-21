import type { FC } from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface ToastProps {
  type?: 'success' | 'warning' | 'danger' | 'info';
  message: string;
  onClose?: () => void;
  className?: string;
}

export const Toast: FC<ToastProps> = ({
  type = 'info',
  message,
  onClose,
  className,
}) => {
  const typeConfig = {
    success: {
      border: 'border-[#A6F4C5]',
      bg: 'bg-[#ECFDF3]',
      text: 'text-[#027A48]',
      icon: CheckCircle2,
    },
    warning: {
      border: 'border-[#FEDF89]',
      bg: 'bg-[#FFFAEB]',
      text: 'text-[#B54708]',
      icon: AlertTriangle,
    },
    danger: {
      border: 'border-[#FECDCA]',
      bg: 'bg-[#FEF3F2]',
      text: 'text-[#B42318]',
      icon: AlertCircle,
    },
    info: {
      border: 'border-[#B9E6FE]',
      bg: 'bg-[#F0F9FF]',
      text: 'text-[#026AA2]',
      icon: Info,
    },
  };

  const { border, bg, text, icon: Icon } = typeConfig[type];

  return (
    <div
      role="alert"
      className={cn(
        'flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-xs font-medium shadow-xs transition-all animate-in fade-in duration-200',
        bg,
        border,
        text,
        className
      )}
    >
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded hover:bg-black/5 transition-colors shrink-0 cursor-pointer"
          aria-label="Dismiss notification"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
