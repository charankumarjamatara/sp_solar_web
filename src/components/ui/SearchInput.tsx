import { useState } from 'react';
import type { ChangeEvent, FC } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface SearchInputProps {
  placeholder?: string;
  value?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  onSearch?: (query: string) => void;
  className?: string;
  disabled?: boolean;
}

export const SearchInput: FC<SearchInputProps> = ({
  placeholder = 'Search...',
  value,
  onChange,
  onSearch,
  className,
  disabled = false,
}) => {
  const [internalQuery, setInternalQuery] = useState('');
  const query = value !== undefined ? value : internalQuery;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (value === undefined) {
      setInternalQuery(e.target.value);
    }
    onChange?.(e);
    onSearch?.(e.target.value);
  };

  const handleClear = () => {
    if (value === undefined) {
      setInternalQuery('');
    }
    onSearch?.('');
  };

  return (
    <div className={cn('relative w-full', className)}>
      <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#667085]">
        <Search className="w-4 h-4" />
      </div>

      <input
        type="text"
        value={query}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        className={cn(
          'w-full bg-[#F7F8FA] hover:bg-white focus:bg-white text-xs text-[#172033] placeholder:text-[#98A2B3]',
          'pl-9 pr-8 py-2 rounded-lg border border-[#E4E7EC] transition-all',
          'focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746]',
          'disabled:bg-[#F7F8FA] disabled:text-[#98A2B3] disabled:cursor-not-allowed'
        )}
      />

      {query && !disabled && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[#667085] hover:text-[#172033] cursor-pointer"
          aria-label="Clear search"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
