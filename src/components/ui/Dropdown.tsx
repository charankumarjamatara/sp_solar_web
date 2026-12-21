import React, { useState, useRef, useEffect } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface DropdownOption {
  label: string;
  value: string;
  icon?: ReactNode;
  description?: string;
}

export interface DropdownProps {
  label?: string;
  options: DropdownOption[];
  value?: string;
  placeholder?: string;
  onChange?: (value: string) => void;
  className?: string;
  disabled?: boolean;
}

export const Dropdown: React.FC<DropdownProps> = ({
  label,
  options,
  value,
  placeholder = 'Select option',
  onChange,
  className,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className={cn('relative w-full text-left', className)}>
      {label && (
        <label className="block text-xs font-semibold text-[#172033] mb-1.5">
          {label}
        </label>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          'w-full flex items-center justify-between gap-2 bg-white text-[#172033] text-sm rounded-lg border border-[#E4E7EC] py-2 px-3 transition-colors',
          'focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]',
          disabled && 'bg-[#F7F8FA] text-[#98A2B3] cursor-not-allowed',
          isOpen && 'border-[#DDA746] ring-1 ring-[#DDA746]'
        )}
      >
        <div className="flex items-center gap-2 truncate">
          {selectedOption?.icon}
          <span className={cn('truncate', !selectedOption && 'text-[#98A2B3]')}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-[#667085] transition-transform duration-200 shrink-0',
            isOpen && 'rotate-180 text-[#DDA746]'
          )}
        />
      </button>

      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-white rounded-lg border border-[#E4E7EC] shadow-md py-1 max-h-60 overflow-y-auto">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                onChange?.(option.value);
                setIsOpen(false);
              }}
              className={cn(
                'w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors',
                option.value === value
                  ? 'bg-[#F7F8FA] text-[#001735] font-semibold'
                  : 'text-[#172033] hover:bg-[#F7F8FA]'
              )}
            >
              {option.icon && <span className="text-[#667085] shrink-0">{option.icon}</span>}
              <div className="flex-1 truncate">
                <div className="truncate">{option.label}</div>
                {option.description && (
                  <div className="text-xs text-[#667085] truncate font-normal">
                    {option.description}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
