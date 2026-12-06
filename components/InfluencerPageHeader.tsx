import { InfluencerNavSwitcher, type InfluencerTab } from './InfluencerNavSwitcher';

export interface InfluencerPageHeaderProps {
  title: string;
  subtitle?: React.ReactNode;
  activeTab?: InfluencerTab;
  onTabChange?: (tab: InfluencerTab) => void;
  className?: string;
  appliedCount?: number;
}

export function InfluencerPageHeader({
  title,
  subtitle,
  activeTab,
  onTabChange,
  className = 'mb-8',
  appliedCount,
}: InfluencerPageHeaderProps) {
  return (
    <div className={`flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 ${className}`}>
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[rgb(var(--color-text-primary))]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm sm:text-base text-[rgb(var(--color-text-secondary))] mt-0.5 sm:mt-1">
            {subtitle}
          </p>
        )}
      </div>
      <div className="w-full md:w-auto flex-shrink-0">
        <InfluencerNavSwitcher
          activeTab={activeTab}
          onTabChange={onTabChange}
          appliedCount={appliedCount}
          className="mb-0"
        />
      </div>
    </div>
  );
}
