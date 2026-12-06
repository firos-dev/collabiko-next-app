import { motion } from 'motion/react';
import { Home, Search, Target, Building2 } from 'lucide-react';

export interface BrandNavSwitcherProps {
  activeTab?: 'home' | 'search' | 'campaign' | 'profile';
  campaignLabel?: string;
  className?: string;
}

export function BrandNavSwitcher({
  activeTab,
  campaignLabel,
  className = 'mb-8',
}: BrandNavSwitcherProps) {
  const tabs = [
    {
      id: 'home' as const,
      label: 'Home',
      href: '/brand-home',
      icon: Home,
    },
    {
      id: 'search' as const,
      label: 'Search Influencers',
      href: '/search-influencers',
      icon: Search,
    },
    {
      id: 'campaign' as const,
      label: campaignLabel || 'Create Campaign',
      href: '/create-campaign',
      icon: Target,
    },
    {
      id: 'profile' as const,
      label: 'Profile',
      href: '/brand-profile',
      icon: Building2,
    },
  ];

  const handleTabClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    isCurrent: boolean
  ) => {
    e.preventDefault();
    if (isCurrent) return;
    window.history.pushState({}, '', href);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className={className}
    >
      <div className="flex items-center gap-1 sm:gap-2 p-1 sm:p-1.5 glass rounded-xl sm:rounded-2xl border border-[rgb(var(--color-border-light))] w-full sm:w-auto shadow-sm overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <a
              key={tab.id}
              href={tab.href}
              onClick={(e) => handleTabClick(e, tab.href, isActive)}
              className={`px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl transition-all text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap flex-1 sm:flex-initial ${
                isActive
                  ? 'gradient-primary text-white shadow-primary-glow cursor-default'
                  : 'bg-transparent text-[rgb(var(--color-text-secondary))] hover:bg-[rgb(var(--color-background-secondary))] hover:text-[rgb(var(--color-text-primary))] cursor-pointer'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
              <span>{tab.label}</span>
            </a>
          );
        })}
      </div>
    </motion.div>
  );
}
