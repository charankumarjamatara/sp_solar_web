import type { FC } from 'react';
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { ROLE_CONFIGS } from '../../theme/tokens';
import { NotificationDropdown } from './NotificationDropdown';
import { UserProfileDropdown } from './UserProfileDropdown';

interface HeaderProps {
  isSidebarCollapsed: boolean;
  onToggleSidebarCollapse: () => void;
  onOpenMobileMenu: () => void;
  pageTitle?: string;
}

export const Header: FC<HeaderProps> = ({
  isSidebarCollapsed,
  onToggleSidebarCollapse,
  onOpenMobileMenu,
  pageTitle,
}) => {
  const roleConfig = ROLE_CONFIGS.admin;

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#EAECF0] flex items-center justify-between px-4 sm:px-6 lg:px-8">
      {/* Left: Toggle + Brand (mobile) / Portal Title (desktop) */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 text-[#475467] hover:text-[#001735] hover:bg-[#F5F6F8] rounded-xl transition-colors cursor-pointer shrink-0"
          aria-label="Open mobile navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onToggleSidebarCollapse}
          className="hidden lg:inline-flex items-center justify-center w-9 h-9 text-[#475467] hover:text-[#001735] hover:bg-[#F5F6F8] rounded-xl transition-colors cursor-pointer shrink-0"
          title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isSidebarCollapsed ? (
            <PanelLeftOpen className="w-[18px] h-[18px]" />
          ) : (
            <PanelLeftClose className="w-[18px] h-[18px]" />
          )}
        </button>

        {/* Show compact mobile text header on smaller screens (logo stays in sidebar) */}
        <div className="lg:hidden min-w-0">
          <div className="text-sm font-bold text-[#001735] truncate">SP Solar Solutions</div>
          <div className="text-[11px] text-[#667085] truncate">{roleConfig.portalName}</div>
        </div>

        {/* Desktop portal title */}
        <div className="hidden lg:flex items-center gap-2 min-w-0">
          <span className="text-sm font-bold text-[#001735] truncate">
            {roleConfig.portalName}
          </span>
          {pageTitle && (
            <>
              <span className="text-[#D0D5DD]">/</span>
              <span className="text-sm font-medium text-[#667085] truncate">
                {pageTitle}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right: Notifications & Admin Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <NotificationDropdown />
        <UserProfileDropdown />
      </div>
    </header>
  );
};
