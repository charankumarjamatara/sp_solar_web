import { createContext } from 'react';
import type { AppMessage, MessageFolder } from '../types';

export interface MessageContextType {
  messages: AppMessage[];
  unreadCount: number;
  sendMessage: (
    messageData: Omit<AppMessage, 'id' | 'timestamp' | 'unread' | 'preview'> & {
      unread?: boolean;
      folder?: MessageFolder;
    }
  ) => { success: boolean; message: string; newMessage: AppMessage };
  markAsRead: (messageId: string) => void;
  markAsUnread: (messageId: string) => void;
}

export const MessageContext = createContext<MessageContextType | undefined>(undefined);
