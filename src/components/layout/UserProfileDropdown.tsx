import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Shield } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { ROLE_CONFIGS } from '../../theme/tokens';
import { cn } from '../../utils/cn';

export const UserProfileDropdown: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const roleConfig = ROLE_CONFIGS.admin;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setIsOpen(false);
  };

  if (!user) return null;

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          'flex items-center gap-2.5 p-1.5 sm:px-2.5 rounded-xl border border-transparent hover:border-[#EAECF0] hover:bg-[#F5F6F8] transition-all cursor-pointer',
          isOpen && 'border-[#EAECF0] bg-[#F5F6F8]'
        )}
        aria-label="User account menu"
      >
        <div className="w-8 h-8 rounded-full bg-[#001735] text-[#F2C66D] font-bold text-xs flex items-center justify-center shrink-0">
          {user.name.charAt(0)}
        </div>

        <div className="hidden sm:flex flex-col text-left">
          <span className="text-xs font-semibold text-[#001735] leading-tight">
            {user.name}
          </span>
          <span className="text-[11px] text-[#667085] leading-tight">
            Admin
          </span>
        </div>

        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-[#667085] transition-transform duration-200 hidden sm:block',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#EAECF0] bg-white shadow-[0_12px_32px_rgba(0,23,53,0.12)] py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-4 py-3 border-b border-[#F0F2F5]">
            <p className="text-xs font-bold text-[#001735]">{user.name}</p>
            <p className="text-[11px] text-[#667085] truncate mt-0.5">{user.email}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF8EB] text-[#9A6B16] border border-[#F2C66D]/60 text-[10px] font-semibold">
              <Shield className="w-3 h-3 text-[#DDA746]" />
              {roleConfig.badgeLabel}
            </div>
          </div>

          <div className="px-2 pt-1.5">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#DC2626] hover:bg-[#FEF3F2] rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
