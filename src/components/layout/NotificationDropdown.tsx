import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Check,
  Clock,
  Ticket as TicketIcon,
  FileText,
  Target,
  MessageSquareText,
} from 'lucide-react';
import { useNotifications } from '../../context/useNotifications';
import type { AdminNotificationType } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';

function renderEventIcon(type: AdminNotificationType) {
  switch (type) {
    case 'ticket_raised':
    case 'ticket_assigned':
    case 'ticket_review':
      return <TicketIcon className="w-4 h-4" />;
    case 'report_submitted':
      return <FileText className="w-4 h-4" />;
    case 'lead_feedback':
      return <MessageSquareText className="w-4 h-4" />;
    case 'lead_new':
    default:
      return <Target className="w-4 h-4" />;
  }
}

function getEventIconClasses(type: AdminNotificationType): string {
  switch (type) {
    case 'ticket_raised':
      return 'bg-[#FEF3F2] text-[#B91C1C]';
    case 'ticket_review':
      return 'bg-[#FFF8EB] text-[#9A6B16]';
    case 'ticket_assigned':
    case 'lead_feedback':
      return 'bg-[#EFF8FF] text-[#0369A1]';
    case 'report_submitted':
      return 'bg-[#ECFDF3] text-[#15803D]';
    case 'lead_new':
    default:
      return 'bg-[#FFF8EB] text-[#9A6B16]';
  }
}

function getEventBadgeLabel(type: AdminNotificationType): string {
  switch (type) {
    case 'ticket_raised':
      return 'Ticket Raised';
    case 'ticket_review':
      return 'Needs Review';
    case 'ticket_assigned':
      return 'Assigned';
    case 'report_submitted':
      return 'Daily Report';
    case 'lead_new':
      return 'New Lead';
    case 'lead_feedback':
      return 'Lead Reply';
  }
}

export const NotificationDropdown: React.FC = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const previewItems = notifications.slice(0, 8);

  const handleItemClick = (id: string, targetRoute: string) => {
    markAsRead(id);
    setIsOpen(false);
    navigate(targetRoute);
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          'relative inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#475467] hover:text-[#001735] hover:bg-[#F5F6F8] transition-colors cursor-pointer',
          isOpen && 'bg-[#F5F6F8] text-[#001735]'
        )}
        aria-label="Operations alerts"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F2C66D] px-1 text-[10px] font-bold text-[#001735] ring-2 ring-white leading-none">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[#EAECF0] bg-white shadow-[0_12px_32px_rgba(0,23,53,0.12)] py-2 z-50">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#F0F2F5]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#001735]">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFF8EB] text-[#9A6B16] border border-[#F2C66D]/60">
                  {unreadCount} unread
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-[11px] text-[#667085] hover:text-[#001735] font-medium flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>

          {previewItems.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#667085]">
              No operational notifications at the moment.
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-[#F0F2F5]">
              {previewItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleItemClick(item.id, item.targetRoute)}
                  className={cn(
                    'p-3.5 flex items-start gap-3 transition-colors hover:bg-[#F5F6F8]/70 cursor-pointer',
                    item.unread && 'bg-[#FFFDF7]'
                  )}
                >
                  <div
                    className={cn(
                      'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
                      getEventIconClasses(item.type)
                    )}
                  >
                    {renderEventIcon(item.type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#001735] truncate flex items-center gap-1.5">
                        {item.unread && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#DDA746] shrink-0" />
                        )}
                        <span className="truncate">{item.title}</span>
                      </p>
                      <span className="text-[10px] font-medium text-[#667085] bg-[#F5F6F8] px-1.5 py-0.5 rounded shrink-0">
                        {getEventBadgeLabel(item.type)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#667085] mt-0.5 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <span className="text-[10px] text-[#667085] flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" /> {formatDateTime(item.timestamp)}
                      </span>
                      {item.unread && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(item.id);
                          }}
                          className="text-[10px] font-semibold text-[#C48E28] hover:text-[#001735] inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <Check className="w-3 h-3" /> Mark read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="px-4 pt-2 pb-1 border-t border-[#F0F2F5]">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/admin/notifications');
              }}
              className="w-full py-1.5 text-center text-xs font-semibold text-[#001735] hover:text-[#C48E28] transition-colors cursor-pointer"
            >
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
