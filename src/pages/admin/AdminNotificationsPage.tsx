import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  Bell,
  CheckCheck,
  Check,
  Ticket as TicketIcon,
  FileText,
  Target,
  MessageSquareText,
  ExternalLink,
  Trash2,
  Shield,
} from 'lucide-react';
import { useNotifications } from '../../context/useNotifications';
import type { AdminNotificationType } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';

type ReadFilter = 'all' | 'unread' | 'read';

const TYPE_OPTIONS: { value: 'all' | AdminNotificationType; label: string }[] = [
  { value: 'all', label: 'All Types' },
  { value: 'ticket_raised', label: 'Ticket Raised' },
  { value: 'ticket_review', label: 'Ticket Awaiting Review' },
  { value: 'ticket_assigned', label: 'Ticket Assigned' },
  { value: 'report_submitted', label: 'Daily Report Submitted' },
  { value: 'lead_new', label: 'New Lead' },
  { value: 'lead_feedback', label: 'Lead Reply' },
];

function getTypeLabel(type: AdminNotificationType): string {
  return TYPE_OPTIONS.find((o) => o.value === type)?.label || 'Alert';
}

function renderTypeIcon(type: AdminNotificationType) {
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

function getTypeIconStyles(type: AdminNotificationType): string {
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

export const AdminNotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    clearNotification,
  } = useNotifications();

  const [readFilter, setReadFilter] = useState<ReadFilter>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | AdminNotificationType>('all');

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (readFilter === 'unread' && !n.unread) return false;
      if (readFilter === 'read' && n.unread) return false;
      if (typeFilter !== 'all' && n.type !== typeFilter) return false;
      return true;
    });
  }, [notifications, readFilter, typeFilter]);

  const readCount = notifications.length - unreadCount;

  const handleOpenNotification = (id: string, targetRoute: string) => {
    markAsRead(id);
    navigate(targetRoute);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Alerts for tickets, leads, and daily reports."
        actions={
          unreadCount > 0 ? (
            <Button
              variant="primary"
              size="sm"
              onClick={markAllAsRead}
              icon={<CheckCheck className="w-3.5 h-3.5" />}
            >
              Mark All as Read ({unreadCount})
            </Button>
          ) : undefined
        }
      />

      {/* Filter Bar */}
      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#F5F6F8] border border-[#EAECF0]">
          {(
            [
              { key: 'all', label: `All (${notifications.length})` },
              { key: 'unread', label: `Unread (${unreadCount})` },
              { key: 'read', label: `Read (${readCount})` },
            ] as { key: ReadFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setReadFilter(tab.key)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                readFilter === tab.key
                  ? 'bg-[#001735] text-white shadow-xs'
                  : 'text-[#667085] hover:text-[#001735]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-56">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | AdminNotificationType)}
            aria-label="Filter notifications by event type"
            className="w-full h-9 px-3 text-xs bg-[#F5F6F8] hover:bg-white focus:bg-white border border-[#EAECF0] rounded-xl text-[#001735] focus:outline-none focus:border-[#DDA746] focus:ring-1 focus:ring-[#DDA746] transition-all"
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Notifications List */}
      <Card>
        {filtered.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Bell className="w-6 h-6 text-[#667085]" />}
              title="No Notifications"
              description={
                readFilter === 'unread'
                  ? 'You have read all operational alerts.'
                  : 'No operational alerts match the selected filter.'
              }
              action={
                readFilter !== 'all' || typeFilter !== 'all' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setReadFilter('all');
                      setTypeFilter('all');
                    }}
                  >
                    Show All Notifications
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-[#F0F2F5]">
            {filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => handleOpenNotification(item.id, item.targetRoute)}
                className={cn(
                  'p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F6F8]/70 transition-colors cursor-pointer',
                  item.unread && 'bg-[#FFFDF7]'
                )}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={cn(
                      'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
                      getTypeIconStyles(item.type)
                    )}
                  >
                    {renderTypeIcon(item.type)}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.unread && (
                        <span
                          className="w-2 h-2 rounded-full bg-[#DDA746] shrink-0"
                          aria-label="Unread"
                        />
                      )}
                      <span className="text-sm font-semibold text-[#001735]">
                        {item.title}
                      </span>
                      <Badge variant={item.unread ? 'gold' : 'neutral'} size="sm">
                        {getTypeLabel(item.type)}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#475467] leading-relaxed">
                      {item.description}
                    </p>
                    <p className="text-[11px] text-[#667085]">
                      {formatDateTime(item.timestamp)}
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-center gap-2 shrink-0 self-end sm:self-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  {item.unread && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => markAsRead(item.id)}
                      className="h-8 px-2.5 text-xs"
                      icon={<Check className="w-3.5 h-3.5" />}
                    >
                      Mark Read
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenNotification(item.id, item.targetRoute)}
                    className="h-8 px-2.5 text-xs"
                    icon={<ExternalLink className="w-3.5 h-3.5" />}
                  >
                    Open
                  </Button>
                  <button
                    type="button"
                    onClick={() => clearNotification(item.id)}
                    className="p-2 rounded-lg text-[#667085] hover:text-[#B91C1C] hover:bg-[#FEF3F2] transition-colors cursor-pointer"
                    title="Clear notification"
                    aria-label={`Clear ${item.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Frontend-only Persistence Notice */}
      <div className="p-3.5 rounded-xl bg-white border border-[#EAECF0] flex items-start gap-2.5 text-xs text-[#667085]">
        <Shield className="w-4 h-4 text-[#98A2B3] shrink-0 mt-0.5" />
        <span>
          Notifications are derived locally from active session records and read/dismissed states persist in browser session storage. Real-time push delivery and cross-device synchronization require backend support.
        </span>
      </div>
    </div>
  );
};
