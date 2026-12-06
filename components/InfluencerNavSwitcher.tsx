import { motion } from 'motion/react';
import { Briefcase, User, ClipboardList } from 'lucide-react';

export type InfluencerTab = 'campaigns' | 'applied' | 'profile';

export interface InfluencerNavSwitcherProps {
  activeTab?: InfluencerTab;
  onTabChange?: (tab: InfluencerTab) => void;
  className?: string;
  appliedCount?: number;
}

export function InfluencerNavSwitcher({
  activeTab = 'campaigns',
  onTabChange,
  className = 'mb-8',
  appliedCount,
}: InfluencerNavSwitcherProps) {
  const tabs = [
    {
      id: 'campaigns' as const,
      label: 'Available Campaigns',
      icon: Briefcase,
    },
    {
      id: 'applied' as const,
      label: 'Applied Campaigns',
      icon: ClipboardList,
      count: appliedCount,
    },
    {
      id: 'profile' as const,
      label: 'Profile',
      icon: User,
    },
  ];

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
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange?.(tab.id)}
              className={`px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl transition-all text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap flex-1 sm:flex-initial ${
                isActive
                  ? 'gradient-primary text-white shadow-primary-glow cursor-default'
                  : 'bg-transparent text-[rgb(var(--color-text-secondary))] hover:bg-[rgb(var(--color-background-secondary))] hover:text-[rgb(var(--color-text-primary))] cursor-pointer'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold leading-none ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-primary))]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
