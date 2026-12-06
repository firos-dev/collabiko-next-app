import { BrandNavSwitcher } from './BrandNavSwitcher';

export interface BrandPageHeaderProps {
  title: string;
  subtitle?: React.ReactNode;
  activeTab?: 'home' | 'search' | 'campaign' | 'profile';
  campaignLabel?: string;
  className?: string;
}

export function BrandPageHeader({
  title,
  subtitle,
  activeTab,
  campaignLabel,
  className = 'mb-8',
}: BrandPageHeaderProps) {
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
        <BrandNavSwitcher
          activeTab={activeTab}
          campaignLabel={campaignLabel}
          className="mb-0"
        />
      </div>
    </div>
  );
}
