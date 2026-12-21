import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import type { TableColumn } from '../../types';

export interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  keyExtractor: (item: T) => string;
  emptyMessage?: string;
  onRowClick?: (item: T) => void;
  isLoading?: boolean;
}

export function Table<T>({
  columns,
  data,
  keyExtractor,
  emptyMessage = 'No records found',
  onRowClick,
  isLoading = false,
}: TableProps<T>) {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-[#EAECF0] bg-white shadow-[0_2px_12px_rgba(0,23,53,0.04)]">
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="bg-[#F8F9FB] border-b border-[#EAECF0] text-xs font-semibold text-[#667085]">
            {columns.map((col) => (
              <th key={col.key} className={cn('py-3.5 px-4', col.className)}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0F2F5]">
          {isLoading ? (
            <tr>
              <td colSpan={columns.length} className="py-12 text-center text-[#667085]">
                <div className="flex flex-col items-center justify-center gap-2">
                  <div className="w-6 h-6 border-2 border-[#DDA746] border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs">Loading records...</span>
                </div>
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="py-10 text-center text-[#667085] text-xs">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((item) => (
              <tr
                key={keyExtractor(item)}
                onClick={() => onRowClick?.(item)}
                className={cn(
                  'transition-colors hover:bg-[#F5F6F8]/70',
                  onRowClick && 'cursor-pointer'
                )}
              >
                {columns.map((col) => (
                  <td key={col.key} className={cn('py-3.5 px-4 text-[#001735]', col.className)}>
                    {col.render ? (
                      col.render(item)
                    ) : (
                      (item as Record<string, unknown>)[col.key] as ReactNode
                    )}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
