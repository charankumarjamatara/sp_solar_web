import React, { useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { X, LogOut } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ADMIN_NAVIGATION } from './navConfig';
import { useAuth } from '../../context/useAuth';
import { cn } from '../../utils/cn';

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const prevPathnameRef = useRef(location.pathname);

  useEffect(() => {
    if (prevPathnameRef.current !== location.pathname) {
      prevPathnameRef.current = location.pathname;
      onClose();
    }
  }, [location.pathname, onClose]);

  if (!isOpen) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#001126]/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-4/5 max-w-xs h-full bg-white text-[#001735] flex flex-col shadow-xl z-10">
        <div className="h-16 px-4 border-b border-[#F0F2F5] flex items-center justify-between">
          <BrandLogo tone="dark" subtitle="Admin Panel" />
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#667085] hover:text-[#001735] hover:bg-[#F5F6F8] cursor-pointer"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {ADMIN_NAVIGATION.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.href}
                to={item.href}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all select-none',
                    isActive
                      ? 'bg-[#001735] text-white shadow-[0_2px_8px_rgba(0,23,53,0.16)]'
                      : 'text-[#475467] hover:bg-[#F5F6F8] hover:text-[#001735]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'w-[18px] h-[18px] shrink-0 transition-colors',
                        isActive
                          ? 'text-[#F2C66D]'
                          : 'text-[#667085] group-hover:text-[#001735]'
                      )}
                    />
                    <span>{item.name}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* User Footer with Logout */}
        <div className="px-4 py-3.5 border-t border-[#F0F2F5] flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#001735] text-[#F2C66D] font-bold flex items-center justify-center text-xs shrink-0">
              {user?.name.charAt(0) || 'A'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#001735] truncate">
                {user?.name || 'Administrator'}
              </div>
              <div className="text-[11px] text-[#667085] truncate">Admin</div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className="p-2 text-[#667085] hover:text-[#DC2626] hover:bg-[#FEF3F2] rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
