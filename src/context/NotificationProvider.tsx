import React, { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AdminNotification } from '../types';
import { useTickets } from './useTickets';
import { useLeads } from './useLeads';
import { useReports } from './useReports';
import { NotificationContext } from './notification-context';

const NOTIFICATIONS_STORAGE_KEY = 'sp_solar_notifications_state';

interface StoredNotificationState {
  readIds: string[];
  dismissedIds: string[];
}

function loadStoredState(): StoredNotificationState {
  try {
    const raw = sessionStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredNotificationState>;
      return {
        readIds: Array.isArray(parsed.readIds)
          ? parsed.readIds.filter((id): id is string => typeof id === 'string')
          : [],
        dismissedIds: Array.isArray(parsed.dismissedIds)
          ? parsed.dismissedIds.filter((id): id is string => typeof id === 'string')
          : [],
      };
    }
  } catch {
    // Fallback on invalid sessionStorage data
  }
  return { readIds: [], dismissedIds: [] };
}

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { tickets } = useTickets();
  const { leads } = useLeads();
  const { reports } = useReports();

  const [storedState, setStoredState] = useState<StoredNotificationState>(() => loadStoredState());

  const saveState = (next: StoredNotificationState) => {
    setStoredState(next);
    try {
      sessionStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Session storage fallback
    }
  };

  const notifications = useMemo<AdminNotification[]>(() => {
    const readSet = new Set(storedState.readIds);
    const dismissedSet = new Set(storedState.dismissedIds);
    const items: AdminNotification[] = [];

    // 1. Ticket lifecycle alerts derived from live TicketProvider
    tickets.forEach((t) => {
      if (t.status === 'awaiting_review') {
        const id = `notif_ticket_review_${t.id}`;
        if (!dismissedSet.has(id)) {
          items.push({
            id,
            title: 'Ticket Awaiting Admin Review',
            description: `${t.ticketNumber} (${t.customerName}) — ${t.assignedTechnician || 'Technician'} submitted repair work.`,
            type: 'ticket_review',
            timestamp: t.updatedAt || t.createdAt,
            unread: !readSet.has(id),
            targetRoute: `/admin/tickets?ticket=${encodeURIComponent(t.ticketNumber)}`,
            entityLabel: t.ticketNumber,
          });
        }
      } else if (t.status === 'open' || t.status === 'pending_approval') {
        const id = `notif_ticket_raised_${t.id}`;
        if (!dismissedSet.has(id)) {
          items.push({
            id,
            title: t.priority === 'urgent' ? 'Urgent Ticket Raised' : 'New Service Ticket Raised',
            description: `${t.ticketNumber} (${t.customerName}) — ${t.issue || t.title}`,
            type: 'ticket_raised',
            timestamp: t.createdAt,
            unread: !readSet.has(id),
            targetRoute: `/admin/tickets?ticket=${encodeURIComponent(t.ticketNumber)}`,
            entityLabel: t.ticketNumber,
          });
        }
      } else if (t.status === 'assigned') {
        const id = `notif_ticket_assigned_${t.id}`;
        if (!dismissedSet.has(id)) {
          items.push({
            id,
            title: 'Ticket Assigned',
            description: `${t.ticketNumber} assigned to ${t.assignedTechnician}.`,
            type: 'ticket_assigned',
            timestamp: t.updatedAt || t.createdAt,
            unread: !readSet.has(id),
            targetRoute: `/admin/tickets?ticket=${encodeURIComponent(t.ticketNumber)}`,
            entityLabel: t.ticketNumber,
          });
        }
      }
    });

    // 2. Daily reports awaiting review from live ReportProvider
    reports.forEach((r) => {
      if (r.status === 'submitted') {
        const id = `notif_report_submitted_${r.id}`;
        if (!dismissedSet.has(id)) {
          items.push({
            id,
            title: 'Daily Work Report Submitted',
            description: `${r.reportCode} by ${r.employeeName} — ${r.activitiesSummary}`,
            type: 'report_submitted',
            timestamp: r.updatedAt || r.date,
            unread: !readSet.has(id),
            targetRoute: '/admin/reports',
            entityLabel: r.reportCode,
          });
        }
      }
    });

    // 3. New leads & salesperson replies from live LeadProvider
    leads.forEach((l) => {
      if (l.status === 'new') {
        const id = `notif_lead_new_${l.id}`;
        if (!dismissedSet.has(id)) {
          items.push({
            id,
            title: 'New Lead Submitted',
            description: `${l.leadNumber} (${l.customerName}) — ${l.estimatedCapacityKw} kW in ${l.location}`,
            type: 'lead_new',
            timestamp: l.createdAt,
            unread: !readSet.has(id),
            targetRoute: `/admin/leads?lead=${encodeURIComponent(l.leadNumber)}`,
            entityLabel: l.leadNumber,
          });
        }
      }

      (l.adminFeedback || []).forEach((fb) => {
        if (fb.salespersonReply) {
          const id = `notif_lead_reply_${l.id}_${fb.id}`;
          if (!dismissedSet.has(id)) {
            items.push({
              id,
              title: 'Salesperson Replied to Lead Feedback',
              description: `${l.leadNumber} (${l.assignedSalesperson}): ${fb.salespersonReply}`,
              type: 'lead_feedback',
              timestamp: fb.repliedAt || fb.createdAt,
              unread: !readSet.has(id),
              targetRoute: `/admin/leads?lead=${encodeURIComponent(l.leadNumber)}`,
              entityLabel: l.leadNumber,
            });
          }
        }
      });
    });

    return items.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [tickets, leads, reports, storedState]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  const markAsRead = (notificationId: string) => {
    if (storedState.readIds.includes(notificationId)) return;
    saveState({
      ...storedState,
      readIds: [...storedState.readIds, notificationId],
    });
  };

  const markAllAsRead = () => {
    const allIds = Array.from(new Set([...storedState.readIds, ...notifications.map((n) => n.id)]));
    saveState({
      ...storedState,
      readIds: allIds,
    });
  };

  const clearNotification = (notificationId: string) => {
    const nextDismissed = storedState.dismissedIds.includes(notificationId)
      ? storedState.dismissedIds
      : [...storedState.dismissedIds, notificationId];
    const nextRead = storedState.readIds.includes(notificationId)
      ? storedState.readIds
      : [...storedState.readIds, notificationId];
    saveState({
      readIds: nextRead,
      dismissedIds: nextDismissed,
    });
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        clearNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
