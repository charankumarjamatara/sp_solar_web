import type { FC } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ADMIN_NAVIGATION } from './navConfig';
import { useAuth } from '../../context/useAuth';
import { cn } from '../../utils/cn';

interface SidebarProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  className?: string;
}

export const Sidebar: FC<SidebarProps> = ({
  isCollapsed = false,
  className,
}) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside
      className={cn(
        'bg-white text-[#001735] flex flex-col shrink-0 border-r border-[#EAECF0] h-screen sticky top-0 transition-all duration-200 z-30',
        isCollapsed ? 'w-[76px]' : 'w-60',
        className
      )}
    >
      {/* Top Brand Header — mirrors the SP Solar mobile app header */}
      <div
        className={cn(
          'h-16 border-b border-[#F0F2F5] flex items-center shrink-0',
          isCollapsed ? 'justify-center px-3' : 'px-5'
        )}
      >
        <BrandLogo collapsed={isCollapsed} tone="dark" subtitle="Admin Panel" />
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {ADMIN_NAVIGATION.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.href}
              to={item.href}
              title={isCollapsed ? item.name : undefined}
              className={({ isActive }) =>
                cn(
                  'group flex items-center rounded-xl text-[13px] font-semibold transition-all select-none',
                  isCollapsed ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2.5',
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
                  {!isCollapsed && <span className="truncate">{item.name}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Admin Profile & Logout */}
      <div
        className={cn(
          'border-t border-[#F0F2F5] flex items-center shrink-0',
          isCollapsed ? 'p-3 flex-col gap-2 justify-center' : 'px-4 py-3.5 justify-between'
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#001735] text-[#F2C66D] font-bold flex items-center justify-center text-xs shrink-0">
            {user?.name.charAt(0) || 'A'}
          </div>

          {!isCollapsed && (
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#001735] truncate">
                {user?.name || 'Administrator'}
              </div>
              <div className="text-[11px] text-[#667085] truncate">Admin</div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title="Sign Out"
          aria-label="Sign Out"
          className="p-2 text-[#667085] hover:text-[#DC2626] hover:bg-[#FEF3F2] rounded-lg transition-colors shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
