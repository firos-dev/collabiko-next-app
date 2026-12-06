import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  Moon,
  Sun,
  LogOut,
  User,
  Users,
  X,
  ArrowLeft,
  MessageSquare,
  Briefcase,
  DollarSign,
  Menu,
  Edit,
  CheckCircle2,
  Building2,
  ClipboardList,
} from 'lucide-react';
import { clearAuth } from '../src/api/auth-storage';
import { getMyBrandProfile } from '../src/api/brands';
import { getMyInfluencerProfile } from '../src/api/influencers';
import logo from '../assets/Logo.png';
import {
  useNotifications,
  formatNotificationTime,
  getNotificationRoute,
} from '../src/context/NotificationContext';

interface CachedBrandData {
  brandName: string;
  logoUrl: string | null;
  managerName: string;
}

interface CachedInfluencerData {
  name: string;
  avatarUrl: string | null;
}

let cachedBrandProfile: CachedBrandData | null = null;
let cachedInfluencerProfile: CachedInfluencerData | null = null;

interface DashboardHeaderProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  userType: 'brand' | 'influencer';
  userName?: string;
  userSubtitle?: string;
  userLogo?: string | null;
  showBackButton?: boolean;
  onBackClick?: () => void;
  onEditProfile?: () => void;
  onViewAppliedCampaigns?: () => void;
}

export function DashboardHeader({
  theme,
  toggleTheme,
  userType,
  userName,
  userSubtitle,
  userLogo,
  showBackButton = false,
  onBackClick,
  onEditProfile,
  onViewAppliedCampaigns,
}: DashboardHeaderProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [brandData, setBrandData] = useState<CachedBrandData | null>(cachedBrandProfile);
  const [influencerData, setInfluencerData] = useState<CachedInfluencerData | null>(cachedInfluencerProfile);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    if (userType === 'brand') {
      if (!cachedBrandProfile) {
        getMyBrandProfile()
          .then((data) => {
            if (!isCancelled && data) {
              const managerName = [data.user?.firstName, data.user?.lastName].filter(Boolean).join(' ') || 'Brand Manager';
              const resolved: CachedBrandData = {
                brandName: data.brandName || '',
                logoUrl: data.logoUrl || null,
                managerName,
              };
              cachedBrandProfile = resolved;
              setBrandData(resolved);
            }
          })
          .catch(() => {});
      }

      const handleBrandUpdate = (e: Event) => {
        const customEvent = e as CustomEvent;
        if (customEvent.detail) {
          const detail = customEvent.detail;
          const managerName = [detail.user?.firstName, detail.user?.lastName].filter(Boolean).join(' ') || 'Brand Manager';
          const resolved: CachedBrandData = {
            brandName: detail.brandName || '',
            logoUrl: detail.logoUrl || null,
            managerName,
          };
          cachedBrandProfile = resolved;
          setBrandData(resolved);
          setImageError(false);
        }
      };

      window.addEventListener('collabiko_brand_profile_updated', handleBrandUpdate);
      return () => {
        isCancelled = true;
        window.removeEventListener('collabiko_brand_profile_updated', handleBrandUpdate);
      };
    } else if (userType === 'influencer') {
      if (!cachedInfluencerProfile) {
        getMyInfluencerProfile()
          .then((data) => {
            if (!isCancelled && data) {
              const name = [data.user?.firstName, data.user?.lastName].filter(Boolean).join(' ') || 'Influencer';
              const resolved: CachedInfluencerData = {
                name,
                avatarUrl: data.user?.avatarUrl || null,
              };
              cachedInfluencerProfile = resolved;
              setInfluencerData(resolved);
            }
          })
          .catch(() => {});
      }

      const handleInfluencerUpdate = (e: Event) => {
        const customEvent = e as CustomEvent;
        if (customEvent.detail) {
          const detail = customEvent.detail;
          const name = [detail.user?.firstName, detail.user?.lastName].filter(Boolean).join(' ') || detail.name || 'Influencer';
          const resolved: CachedInfluencerData = {
            name,
            avatarUrl: detail.user?.avatarUrl || detail.avatarUrl || null,
          };
          cachedInfluencerProfile = resolved;
          setInfluencerData(resolved);
          setImageError(false);
        }
      };

      window.addEventListener('collabiko_influencer_profile_updated', handleInfluencerUpdate);
      return () => {
        isCancelled = true;
        window.removeEventListener('collabiko_influencer_profile_updated', handleInfluencerUpdate);
      };
    }
  }, [userType]);

  const displayName = userName !== undefined
    ? userName
    : userType === 'brand'
    ? (brandData?.brandName || brandData?.managerName || 'Brand Manager')
    : (influencerData?.name || 'Sarah Johnson');

  const displaySubtitle = userSubtitle !== undefined
    ? userSubtitle
    : userType === 'brand'
    ? (brandData?.brandName ? (brandData?.managerName || 'Brand Manager') : 'Brand')
    : 'Influencer';

  const displayLogo = userLogo !== undefined
    ? userLogo
    : userType === 'brand'
    ? (brandData?.logoUrl || null)
    : (influencerData?.avatarUrl || null);

  useEffect(() => {
    setImageError(false);
  }, [displayLogo]);

  const brandInitials = userType === 'brand'
    ? (() => {
        const text = (brandData?.brandName || displayName || '').trim();
        if (!text || text.toLowerCase() === 'brand' || text.toLowerCase() === 'brand manager') {
          return 'BM';
        }
        const parts = text.split(/\s+/).filter(Boolean);
        if (parts.length >= 2) {
          return (parts[0][0] + parts[1][0]).toUpperCase();
        }
        return text.slice(0, 2).toUpperCase();
      })()
    : null;

  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    pushPermission,
    requestPushPermission,
  } = useNotifications();

  const handleBackClick = () => {
    if (onBackClick) {
      onBackClick();
    } else {
      window.history.back();
    }
  };

  const handleLogoClick = () => {
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return (
    <>
      <header className="glass border-b border-[rgb(var(--color-border-light))] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-12 py-3 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-4 min-w-0">
              {showBackButton && (
                <button
                  onClick={handleBackClick}
                  className="p-1.5 sm:p-2 hover:bg-[rgb(var(--color-background-secondary))] rounded-lg sm:rounded-xl transition-colors flex-shrink-0"
                  aria-label="Go back"
                >
                  <ArrowLeft className="w-5 h-5 text-[rgb(var(--color-text-secondary))]" />
                </button>
              )}
              <button onClick={handleLogoClick} className="flex items-center gap-2 group min-w-0 text-left">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg overflow-hidden transition-transform group-hover:scale-110 flex-shrink-0">
                  <img src={logo} alt="Collabiko Logo" className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-bold text-[rgb(var(--color-text-primary))] truncate">Collabiko</h1>
                  <p className="text-xs text-[rgb(var(--color-text-secondary))] hidden sm:block truncate">
                    {userType === 'brand' ? 'Brand Dashboard' : 'Influencer Dashboard'}
                  </p>
                </div>
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
              <motion.button
                onClick={toggleTheme}
                className="p-1.5 sm:p-2 hover:bg-[rgb(var(--color-background-secondary))] rounded-lg sm:rounded-xl transition-colors"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              >
                {theme === 'light' ? (
                  <Moon className="w-5 h-5 text-[rgb(var(--color-text-secondary))]" />
                ) : (
                  <Sun className="w-5 h-5 text-yellow-500" />
                )}
              </motion.button>

              <motion.button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-1.5 sm:p-2 hover:bg-[rgb(var(--color-background-secondary))] rounded-lg sm:rounded-xl transition-colors"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5 text-[rgb(var(--color-text-secondary))]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse shadow-sm">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </motion.button>

              {/* User menu */}
              <div className="relative pl-2 sm:pl-3 border-l border-[rgb(var(--color-border-light))]">
                <motion.button
                  onClick={() => setShowUserMenu(prev => !prev)}
                  className="flex items-center gap-2 sm:gap-3 hover:bg-[rgb(var(--color-background-secondary))] rounded-lg sm:rounded-xl p-1 sm:px-2 sm:py-1.5 transition-colors cursor-pointer"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="text-right hidden md:block">
                    <p className="text-sm font-medium text-[rgb(var(--color-text-primary))]">{displayName}</p>
                    <p className="text-xs text-[rgb(var(--color-text-secondary))]">{displaySubtitle}</p>
                  </div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border border-[rgb(var(--color-border-light))] shadow-xs">
                    {displayLogo && !imageError ? (
                      <img
                        src={displayLogo}
                        alt={displaySubtitle}
                        className="w-full h-full object-cover"
                        onError={() => setImageError(true)}
                      />
                    ) : userType === 'brand' ? (
                      brandInitials ? (
                        <span className="text-xs sm:text-sm font-bold text-white tracking-wider">
                          {brandInitials}
                        </span>
                      ) : (
                        <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                      )
                    ) : (
                      <User className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                    )}
                  </div>
                  <Menu className="w-4 h-4 sm:w-5 sm:h-5 text-[rgb(var(--color-text-secondary))]" />
                </motion.button>

                {/* Dropdown */}
                <AnimatePresence>
                  {showUserMenu && (
                    <>
                      {/* Click-away overlay */}
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowUserMenu(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -8 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-full mt-2 w-52 bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] rounded-xl shadow-xl z-50 overflow-hidden"
                      >
                        <div className="px-4 py-3 border-b border-[rgb(var(--color-border-light))] bg-[rgb(var(--color-background-tertiary))]/50">
                          <p className="text-sm font-bold text-[rgb(var(--color-text-primary))] truncate">{displayName}</p>
                          <p className="text-xs text-[rgb(var(--color-text-secondary))] truncate">{displaySubtitle}</p>
                        </div>
                        <button
                          onClick={() => {
                            if (onEditProfile) {
                              onEditProfile();
                            } else {
                              const path = userType === 'brand' ? '/brand-profile' : '/influencer-dashboard?tab=profile';
                              window.history.pushState({}, '', path);
                              window.dispatchEvent(new PopStateEvent('popstate'));
                            }
                            setShowUserMenu(false);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[rgb(var(--color-text-primary))] hover:bg-[rgb(var(--color-background-tertiary))] transition-colors text-left"
                        >
                          <Edit className="w-4 h-4 text-[rgb(var(--color-text-secondary))]" />
                          Edit Profile
                        </button>
                        {userType === 'influencer' && (
                          <button
                            onClick={() => {
                              if (onViewAppliedCampaigns) {
                                onViewAppliedCampaigns();
                              } else {
                                window.history.pushState({}, '', '/influencer-dashboard?tab=applied');
                                window.dispatchEvent(new PopStateEvent('popstate'));
                              }
                              setShowUserMenu(false);
                            }}
                            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[rgb(var(--color-text-primary))] hover:bg-[rgb(var(--color-background-tertiary))] transition-colors text-left"
                          >
                            <ClipboardList className="w-4 h-4 text-[rgb(var(--color-text-secondary))]" />
                            List Applied Campaigns
                          </button>
                        )}
                        <div className="border-t border-[rgb(var(--color-border-light))]" />
                        <button
                          onClick={() => {
                            clearAuth();
                            window.history.pushState({}, '', '/auth');
                            window.dispatchEvent(new PopStateEvent('popstate'));
                            setShowUserMenu(false);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[rgb(var(--color-text-primary))] hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 transition-colors group"
                        >
                          <LogOut className="w-4 h-4 text-[rgb(var(--color-text-secondary))] group-hover:text-red-600 transition-colors" />
                          Logout
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Notifications Panel */}
      <AnimatePresence>
        {showNotifications && (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px]"
              onClick={() => setShowNotifications(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              className="fixed top-20 right-4 w-96 max-w-[calc(100vw-2rem)] bg-[rgb(var(--color-surface))] shadow-2xl rounded-2xl z-50 border border-[rgb(var(--color-border-light))] overflow-hidden flex flex-col"
            >
              <div className="p-4 border-b border-[rgb(var(--color-border-light))] bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="w-5 h-5 text-white" />
                    <h3 className="text-lg font-bold text-white">Notifications</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        onClick={() => markAllAsRead()}
                        className="text-xs text-white/90 hover:text-white underline underline-offset-2 transition-colors font-medium"
                      >
                        Mark all read
                      </button>
                    )}
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="p-1 hover:bg-white/20 rounded-lg transition-colors"
                      aria-label="Close notifications panel"
                    >
                      <X className="w-5 h-5 text-white" />
                    </button>
                  </div>
                </div>

                <div className="mt-1 flex items-center justify-between">
                  <p className="text-xs text-white/80">
                    {unreadCount > 0
                      ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
                      : 'You are all caught up!'}
                  </p>
                </div>

                {pushPermission === 'default' && (
                  <button
                    onClick={() => requestPushPermission()}
                    className="w-full text-left text-xs bg-white/15 hover:bg-white/25 text-white rounded-lg px-2.5 py-1.5 mt-2.5 flex items-center justify-between transition-colors font-medium"
                  >
                    <span>Enable browser push alerts</span>
                    <Bell className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-96 overflow-y-auto divide-y divide-[rgb(var(--color-border-light))]">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <Bell className="w-8 h-8 text-[rgb(var(--color-text-tertiary))] mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-medium text-[rgb(var(--color-text-secondary))]">
                      No notifications yet
                    </p>
                    <p className="text-xs text-[rgb(var(--color-text-tertiary))] mt-1">
                      New updates will appear here
                    </p>
                  </div>
                ) : (
                  notifications.map((notification) => {
                    const isAccepted = notification.title.toLowerCase().includes('accepted');
                    const isApplication =
                      notification.title.toLowerCase().includes('application') ||
                      notification.type === 'application';
                    const isUnread = !notification.readAt;

                    return (
                      <div
                        key={notification.id}
                        onClick={() => {
                          if (isUnread) markAsRead(notification.id);
                          const route = getNotificationRoute(notification, userType);
                          window.history.pushState({}, '', route);
                          window.dispatchEvent(new PopStateEvent('popstate'));
                          setShowNotifications(false);
                        }}
                        className={`p-4 hover:bg-[rgb(var(--color-background-secondary))] transition-colors cursor-pointer ${
                          isUnread ? 'bg-blue-50/60 dark:bg-blue-900/15' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ${
                              isAccepted
                                ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                                : isApplication
                                ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                                : notification.type === 'message'
                                ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400'
                                : notification.type === 'campaign'
                                ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400'
                                : notification.type === 'payment'
                                ? 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400'
                                : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                            }`}
                          >
                            {isAccepted ? (
                              <CheckCircle2 className="w-5 h-5" />
                            ) : isApplication ? (
                              <Users className="w-5 h-5" />
                            ) : notification.type === 'message' ? (
                              <MessageSquare className="w-5 h-5" />
                            ) : notification.type === 'campaign' ? (
                              <Briefcase className="w-5 h-5" />
                            ) : notification.type === 'payment' ? (
                              <DollarSign className="w-5 h-5" />
                            ) : (
                              <Bell className="w-5 h-5" />
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-sm font-bold text-[rgb(var(--color-text-primary))]">
                                {notification.title}
                              </h4>
                              {isUnread && (
                                <span className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-1.5" />
                              )}
                            </div>
                            <p className="text-sm text-[rgb(var(--color-text-secondary))] mt-0.5 line-clamp-2 leading-relaxed">
                              {notification.message}
                            </p>
                            <p className="text-xs text-[rgb(var(--color-text-tertiary))] mt-1.5">
                              {formatNotificationTime(notification.createdAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="p-3 border-t border-[rgb(var(--color-border-light))] bg-[rgb(var(--color-background-secondary))]">
                <button
                  onClick={() => {
                    const path =
                      userType === 'brand' ? '/brand-notifications' : '/influencer-notifications';
                    window.history.pushState({}, '', path);
                    window.dispatchEvent(new PopStateEvent('popstate'));
                    setShowNotifications(false);
                  }}
                  className="w-full text-center text-sm text-[rgb(var(--color-text-link))] hover:text-[rgb(var(--color-text-link-hover))] font-semibold transition-colors py-1"
                >
                  View All Notifications
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
