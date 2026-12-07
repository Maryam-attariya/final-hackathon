import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import api, { TOKEN_KEY } from '../api/axios';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const SocketCtx = createContext(null);
export const useSocket = () => useContext(SocketCtx);

// One authenticated socket per logged-in user + notification state (stored in MongoDB, mirrored here).
export function SocketProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const refreshNotifications = useCallback(async () => {
    const { data } = await api.get('/notifications');
    setNotifications(data.notifications);
    setUnreadCount(data.unreadCount);
  }, []);

  useEffect(() => {
    if (!user) {
      setSocket(null);
      setNotifications([]);
      setUnreadCount(0);
      return undefined;
    }
    refreshNotifications().catch(() => {});
    const s = io(import.meta.env.VITE_API_URL || undefined, { auth: { token: localStorage.getItem(TOKEN_KEY) } });
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('notification:new', ({ notification, unreadCount: count }) => {
      setNotifications((list) => [notification, ...list].slice(0, 50));
      setUnreadCount(count);
      toastRef.current(`${notification.title}: ${notification.message || ''}`, 'info');
    });
    setSocket(s);
    return () => {
      s.disconnect();
      setConnected(false);
    };
  }, [user, refreshNotifications]);

  const markRead = async (id) => {
    const { data } = await api.patch(`/notifications/${id}/read`);
    setNotifications((list) => list.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount(data.unreadCount);
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    setNotifications((list) => list.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <SocketCtx.Provider value={{ socket, connected, notifications, unreadCount, markRead, markAllRead, refreshNotifications }}>
      {children}
    </SocketCtx.Provider>
  );
}

// Subscribe to a socket event for the lifetime of a component.
export function useSocketEvent(event, handler) {
  const { socket } = useSocket();
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!socket) return undefined;
    const fn = (...args) => ref.current(...args);
    socket.on(event, fn);
    return () => socket.off(event, fn);
  }, [socket, event]);
}
