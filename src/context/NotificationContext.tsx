import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BellRing,
  Users,
  CheckCircle2,
  X,
  ArrowRight,
} from 'lucide-react';
import { isAuthenticated, getUserType, getToken } from '../api/auth-storage';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification as deleteNotificationApi,
  ApiNotification,
} from '../api/notifications';

export interface PushToastItem {
  id: string;
  notification: ApiNotification;
  createdAt: number;
}

export interface NotificationContextType {
  notifications: ApiNotification[];
  unreadCount: number;
  loading: boolean;
  pushToasts: PushToastItem[];
  pushPermission: NotificationPermission;
  refreshNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  dismissPushToast: (id: string) => void;
  requestPushPermission: () => Promise<NotificationPermission>;
  triggerPushNotification: (notification: ApiNotification) => void;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

/** Synthesizes a crisp, two-tone notification chime via Web Audio API */
function playNotificationChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    // Gentle cheerful two-tone chime (E5 -> A5)
    osc.frequency.setValueAtTime(659.25, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.1);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.45);
  } catch {
    // Autoplay policy or unsupported audio environment — silently ignore
  }
}

/** Shows an OS-level browser notification if permission is granted */
function showNativeBrowserNotification(
  title: string,
  message: string,
  onClick?: () => void
) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    const notification = new Notification(title, {
      body: message,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: `collabiko-${Date.now()}`,
    });

    notification.onclick = () => {
      window.focus();
      if (onClick) onClick();
      notification.close();
    };
  } catch {
    // Ignore in browsers that require a service worker for Notification constructor
  }
}

export function formatNotificationTime(dateStr?: string | null): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export function getNotificationRoute(
  notification: ApiNotification,
  userType: 'brand' | 'influencer' | null
): string {
  if (userType === 'brand') {
    if (notification.type === 'application' || notification.title.toLowerCase().includes('application')) {
      return '/brand-home';
    }
    return '/brand-notifications';
  }
  if (userType === 'influencer') {
    return '/influencer-notifications';
  }
  return '/';
}

function navigateTo(path: string) {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [pushToasts, setPushToasts] = useState<PushToastItem[]>([]);
  const [pushPermission, setPushPermission] = useState<NotificationPermission>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'default';
  });

  const seenIdsRef = useRef<Set<string>>(new Set());
  const isInitialLoadRef = useRef<boolean>(true);
  const isPollingRef = useRef<boolean>(false);

  const dismissPushToast = useCallback((id: string) => {
    setPushToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const triggerPushNotification = useCallback(
    (notification: ApiNotification) => {
      const toastId = `${notification.id}-${Date.now()}`;
      setPushToasts((prev) => [
        { id: toastId, notification, createdAt: Date.now() },
        ...prev.slice(0, 4), // Keep at most 5 toasts on screen
      ]);

      // Play audio chime
      playNotificationChime();

      // Show native OS notification if allowed
      showNativeBrowserNotification(notification.title, notification.message, () => {
        const route = getNotificationRoute(notification, getUserType());
        navigateTo(route);
      });

      // Auto dismiss after 6 seconds
      setTimeout(() => {
        dismissPushToast(toastId);
      }, 6000);
    },
    [dismissPushToast]
  );

  const fetchLatestNotifications = useCallback(
    async (isBackground = false) => {
      if (!isAuthenticated()) {
        setNotifications([]);
        setUnreadCount(0);
        return;
      }

      if (isPollingRef.current) return;
      isPollingRef.current = true;

      if (!isBackground) setLoading(true);

      try {
        const data = await listNotifications({ limit: 15 });
        const items = data.items || [];
        const count = data.unreadCount ?? items.filter((n) => !n.readAt).length;

        if (isInitialLoadRef.current) {
          // On first load, record existing IDs so we don't alert for old notifications
          items.forEach((item) => seenIdsRef.current.add(item.id));
          isInitialLoadRef.current = false;
        } else {
          // Inspect incoming items for newly arrived unread notifications
          const newlyArrived = items.filter(
            (item) => !seenIdsRef.current.has(item.id) && !item.readAt
          );

          newlyArrived.forEach((newItem) => {
            seenIdsRef.current.add(newItem.id);
            triggerPushNotification(newItem);
          });
        }

        setNotifications(items);
        setUnreadCount(count);
      } catch {
        // Silently tolerate intermittent network errors during polling
      } finally {
        if (!isBackground) setLoading(false);
        isPollingRef.current = false;
      }
    },
    [triggerPushNotification]
  );

  const refreshNotifications = useCallback(async () => {
    await fetchLatestNotifications(false);
  }, [fetchLatestNotifications]);

  const markAsRead = useCallback(async (id: string) => {
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await markNotificationRead(id);
    } catch {
      // Re-fetch on error to ensure sync
      fetchLatestNotifications(true);
    }
  }, [fetchLatestNotifications]);

  const markAllAsRead = useCallback(async () => {
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, readAt: new Date().toISOString() }))
    );
    setUnreadCount(0);

    try {
      await markAllNotificationsRead();
    } catch {
      fetchLatestNotifications(true);
    }
  }, [fetchLatestNotifications]);

  const deleteNotification = useCallback(
    async (id: string) => {
      // Optimistic delete
      setNotifications((prev) => {
        const target = prev.find((n) => n.id === id);
        if (target && !target.readAt) {
          setUnreadCount((c) => Math.max(0, c - 1));
        }
        return prev.filter((n) => n.id !== id);
      });

      try {
        await deleteNotificationApi(id);
      } catch {
        fetchLatestNotifications(true);
      }
    },
    [fetchLatestNotifications]
  );

  const requestPushPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'denied' as NotificationPermission;
    }
    try {
      const permission = await Notification.requestPermission();
      setPushPermission(permission);
      return permission;
    } catch {
      return 'denied' as NotificationPermission;
    }
  }, []);

  // Real-time Event-Driven Stream (Server-Sent Events)
  useEffect(() => {
    // Initial fetch on mount to load existing notifications
    fetchLatestNotifications(false);

    if (!isAuthenticated()) {
      return;
    }

    const token = getToken();
    if (!token) return;

    const base = ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '')) || '/api';
    const streamUrl = `${base}/notifications/stream?token=${encodeURIComponent(token)}`;

    let eventSource: EventSource | null = null;
    let reconnectTimeout: number | null = null;

    const connectStream = () => {
      try {
        eventSource = new EventSource(streamUrl);

        eventSource.onmessage = (event) => {
          try {
            const raw = event.data;
            if (!raw) return;
            const newNotification: ApiNotification = JSON.parse(raw);
            if (newNotification && newNotification.id) {
              if (!seenIdsRef.current.has(newNotification.id)) {
                seenIdsRef.current.add(newNotification.id);
                setNotifications((prev) => [
                  newNotification,
                  ...prev.filter((n) => n.id !== newNotification.id),
                ]);
                setUnreadCount((c) => c + 1);
                triggerPushNotification(newNotification);
              }
            }
          } catch {
            // Ignore non-json heartbeats
          }
        };

        eventSource.onerror = () => {
          if (eventSource?.readyState === EventSource.CLOSED) {
            eventSource.close();
            eventSource = null;
            reconnectTimeout = window.setTimeout(connectStream, 5000);
          }
        };
      } catch {
        reconnectTimeout = window.setTimeout(connectStream, 10000);
      }
    };

    connectStream();

    const handleFocus = () => {
      // Re-sync once when tab regains focus in case notifications arrived during device sleep
      fetchLatestNotifications(true);
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
      if (reconnectTimeout) window.clearTimeout(reconnectTimeout);
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }
    };
  }, [fetchLatestNotifications, triggerPushNotification]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        pushToasts,
        pushPermission,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        dismissPushToast,
        requestPushPermission,
        triggerPushNotification,
      }}
    >
      {children}

      {/* Floating Push Notification Toaster Viewport */}
      <div
        className="fixed top-5 right-5 z-[1090] flex flex-col gap-3 max-w-sm sm:max-w-md w-full pointer-events-none px-4 sm:px-0"
        role="region"
        aria-label="Push notifications"
      >
        <AnimatePresence>
          {pushToasts.map((toast) => {
            const isAccepted = toast.notification.title.toLowerCase().includes('accepted');
            const isApplication =
              toast.notification.title.toLowerCase().includes('application') ||
              toast.notification.type === 'application';

            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: -20, scale: 0.95, x: 20 }}
                animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
                exit={{ opacity: 0, y: -10, scale: 0.9, transition: { duration: 0.2 } }}
                className="pointer-events-auto w-full bg-[rgb(var(--color-surface))] text-[rgb(var(--color-text-primary))] rounded-2xl shadow-2xl border border-[rgb(var(--color-border-light))] overflow-hidden backdrop-blur-xl"
              >
                {/* Accent gradient bar */}
                <div
                  className={`h-1.5 w-full ${
                    isAccepted
                      ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-green-500'
                      : isApplication
                      ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600'
                      : 'bg-gradient-to-r from-purple-600 to-pink-600'
                  }`}
                />

                <div className="p-4 sm:p-5">
                  <div className="flex items-start gap-3.5">
                    {/* Icon Badge */}
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md ${
                        isAccepted
                          ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/20'
                          : isApplication
                          ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-blue-500/20'
                          : 'bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-purple-500/20'
                      }`}
                    >
                      {isAccepted ? (
                        <CheckCircle2 className="w-6 h-6" />
                      ) : isApplication ? (
                        <Users className="w-6 h-6" />
                      ) : (
                        <BellRing className="w-6 h-6" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              isAccepted
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : isApplication
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                                : 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
                            }`}
                          >
                            {isAccepted ? 'Accepted' : isApplication ? 'Application' : 'Alert'}
                          </span>
                          <span className="text-xs text-[rgb(var(--color-text-tertiary))]">
                            Just now
                          </span>
                        </div>

                        <button
                          onClick={() => dismissPushToast(toast.id)}
                          className="p-1 text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-primary))] hover:bg-[rgb(var(--color-background-secondary))] rounded-lg transition-colors"
                          aria-label="Dismiss notification"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <h4 className="text-sm font-bold text-[rgb(var(--color-text-primary))] mt-1.5 line-clamp-1">
                        {toast.notification.title}
                      </h4>

                      <p className="text-xs text-[rgb(var(--color-text-secondary))] mt-1 line-clamp-2 leading-relaxed">
                        {toast.notification.message}
                      </p>

                      {/* Action buttons */}
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          onClick={() => {
                            markAsRead(toast.notification.id);
                            dismissPushToast(toast.id);
                            const route = getNotificationRoute(toast.notification, getUserType());
                            navigateTo(route);
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-white transition-all shadow-sm ${
                            isAccepted
                              ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                              : isApplication
                              ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
                              : 'bg-purple-600 hover:bg-purple-700 shadow-purple-600/20'
                          }`}
                        >
                          <span>View</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => {
                            markAsRead(toast.notification.id);
                            dismissPushToast(toast.id);
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] hover:bg-[rgb(var(--color-background-secondary))] rounded-lg transition-colors"
                        >
                          Mark as read
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}
