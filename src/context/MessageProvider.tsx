import React, { useState } from 'react';
import type { ReactNode } from 'react';
import type { AppMessage } from '../types';
import { MOCK_MESSAGES } from '../mock/data';
import { MessageContext } from './message-context';

const MESSAGES_STORAGE_KEY = 'sp_solar_messages_state';

export const MessageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [messages, setMessages] = useState<AppMessage[]>(() => {
    try {
      const stored = sessionStorage.getItem(MESSAGES_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored) as AppMessage[];
      }
    } catch {
      // Fallback
    }
    return MOCK_MESSAGES;
  });

  const saveMessages = (updated: AppMessage[]) => {
    setMessages(updated);
    try {
      sessionStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Session storage fallback
    }
  };

  // Derive unread count from inbox messages
  const unreadCount = messages.filter((m) => m.folder === 'inbox' && m.unread).length;

  const markAsRead = (messageId: string) => {
    const target = messages.find((m) => m.id === messageId);
    if (!target || !target.unread) return;

    const updated = messages.map((m) =>
      m.id === messageId ? { ...m, unread: false } : m
    );
    saveMessages(updated);
  };

  const markAsUnread = (messageId: string) => {
    const target = messages.find((m) => m.id === messageId);
    if (!target || target.unread) return;

    const updated = messages.map((m) =>
      m.id === messageId ? { ...m, unread: true } : m
    );
    saveMessages(updated);
  };

  const sendMessage = (
    messageData: Omit<AppMessage, 'id' | 'timestamp' | 'unread' | 'preview'> & {
      unread?: boolean;
      folder?: AppMessage['folder'];
    }
  ) => {
    const preview =
      messageData.body.length > 95
        ? `${messageData.body.slice(0, 95)}...`
        : messageData.body;

    const targetFolder =
      messageData.folder ||
      (messageData.type === 'announcement'
        ? ('announcements' as const)
        : messageData.senderRole === 'salesperson'
        ? ('inbox' as const)
        : ('sent' as const));

    const newMessage: AppMessage = {
      ...messageData,
      id: `msg_${Date.now()}`,
      timestamp: new Date().toISOString(),
      unread: messageData.unread !== undefined ? messageData.unread : true,
      preview,
      folder: targetFolder,
    };

    const updated = [newMessage, ...messages];
    saveMessages(updated);

    return {
      success: true,
      message:
        messageData.type === 'announcement'
          ? `Announcement broadcasted to ${messageData.recipientName}.`
          : `Message successfully sent to ${messageData.recipientName}.`,
      newMessage,
    };
  };

  return (
    <MessageContext.Provider
      value={{
        messages,
        unreadCount,
        sendMessage,
        markAsRead,
        markAsUnread,
      }}
    >
      {children}
    </MessageContext.Provider>
  );
};
