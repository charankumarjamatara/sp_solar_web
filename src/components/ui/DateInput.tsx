import { forwardRef } from 'react';
import type { InputHTMLAttributes } from 'react';
import { Calendar } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface DateInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const DateInput = forwardRef<HTMLInputElement, DateInputProps>(
  ({ label, error, helperText, className, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full flex flex-col gap-1.5 text-left">
        {label && (
          <label htmlFor={inputId} className="text-xs font-semibold text-[#172033]">
            {label}
            {props.required && <span className="text-[#F04438] ml-0.5">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          <div className="absolute left-3 flex items-center pointer-events-none text-[#667085]">
            <Calendar className="w-4 h-4" />
          </div>
          <input
            id={inputId}
            ref={ref}
            type="date"
            className={cn(
              'w-full bg-white text-[#172033] text-sm rounded-lg border border-[#E4E7EC] py-2.5 pl-10 pr-3.5 transition-colors',
              'placeholder:text-[#98A2B3]',
              'focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]',
              'disabled:bg-[#F7F8FA] disabled:text-[#98A2B3] disabled:cursor-not-allowed',
              error ? 'border-[#F04438] focus:border-[#F04438] focus:ring-[#F04438]' : '',
              className
            )}
            {...props}
          />
        </div>
        {error ? (
          <p className="text-xs text-[#F04438] font-medium">{error}</p>
        ) : helperText ? (
          <p className="text-xs text-[#667085]">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

DateInput.displayName = 'DateInput';
