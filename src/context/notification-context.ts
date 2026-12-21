import { createContext } from 'react';
import type { AdminNotification } from '../types';

export interface NotificationContextType {
  notifications: AdminNotification[];
  unreadCount: number;
  markAsRead: (notificationId: string) => void;
  markAllAsRead: () => void;
  clearNotification: (notificationId: string) => void;
}

export const NotificationContext = createContext<NotificationContextType | undefined>(undefined);
