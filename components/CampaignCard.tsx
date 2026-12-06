import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calendar,
  MapPin,
  Users,
  Heart,
  Eye,
  Send,
  Edit,
  DollarSign,
  Gift,
  Crown,
  Percent,
  Sparkles,
  ChevronDown,
  Check,
  Target,
  Loader2
} from 'lucide-react';
import type { ApiCampaign } from '../src/api/campaigns';

// --- Types & Interfaces ---

export type CampaignTypeKey =
  | 'Paid Collaboration'
  | 'Barter Collaboration'
  | 'Affiliate Partnership'
  | 'Long Term Ambassador'
  | 'Giveaway Campaign';

export interface NormalizedCampaign {
  id: string;
  title: string;
  description: string;
  category: string;
  niche?: string | null;
  brandName: string;
  brandLogo?: string | null;
  campaignType: CampaignTypeKey;
  campaignGoal?: string | null;
  compensationPrimary: string;
  compensationSubtitle?: string | null;
  deliverables: Array<{ type: string; quantity: number } | string>;
  platforms: string[];
  location: string;
  deadline?: string | null;
  duration?: string | null;
  applicantsCount: number;
  influencersNeeded?: number | null;
  status: 'open' | 'closing-soon' | 'featured' | 'closed' | string;
  raw?: any;
}

export interface CampaignCardProps {
  campaign: ApiCampaign | any;
  role: 'brand' | 'influencer';
  isSaved?: boolean;
  hasApplied?: boolean;
  statusUpdating?: boolean;
  onApply?: (campaign: any) => void;
  onViewDetails?: (campaign: any) => void;
  onToggleSave?: (campaignId: string) => void;
  onEdit?: (campaign: any) => void;
  onViewApplications?: (campaign: any) => void;
  onStatusChange?: (newStatus: string) => void;
}

import { PlatformIcon as CampaignPlatformIcon } from '../src/constants/platforms';
export { CampaignPlatformIcon };

// --- Normalization Parser Helper ---

export function parseCampaign(raw: any): NormalizedCampaign {
  const brandName = raw.brand?.brandName || raw.brandName || 'Brand';
  const brandLogo = raw.brand?.logoUrl || raw.brandLogo || null;
  const reqText = typeof raw.requirements === 'string' ? raw.requirements : '';
  const rawBudget = raw.budget || '';

  // 1. Detect Campaign Type
  let campaignType: CampaignTypeKey = 'Paid Collaboration';
  const typeMatch = reqText.match(/Campaign Type:\s*([^\n\r]+)/i);
  if (typeMatch && typeMatch[1]) {
    const matched = typeMatch[1].trim() as CampaignTypeKey;
    if (
      [
        'Paid Collaboration',
        'Barter Collaboration',
        'Affiliate Partnership',
        'Long Term Ambassador',
        'Giveaway Campaign'
      ].includes(matched)
    ) {
      campaignType = matched;
    }
  } else if (rawBudget.startsWith('Barter:')) {
    campaignType = 'Barter Collaboration';
  } else if (rawBudget.includes('/mo') || rawBudget.toLowerCase().includes('ambassador')) {
    campaignType = 'Long Term Ambassador';
  } else if (rawBudget.includes('%') || rawBudget.toLowerCase().includes('commission')) {
    campaignType = 'Affiliate Partnership';
  } else if (rawBudget.toLowerCase().startsWith('giveaway')) {
    campaignType = 'Giveaway Campaign';
  }

  // 2. Detect Campaign Goal
  let campaignGoal: string | null = null;
  const goalMatch = reqText.match(/Campaign Goal:\s*([^\n\r]+)/i);
  if (goalMatch && goalMatch[1]) {
    campaignGoal = goalMatch[1].trim();
  }

  // 3. Detect Influencers Needed
  let influencersNeeded: number | null = null;
  const countMatch = reqText.match(/Influencers Needed:\s*(\d+)/i);
  if (countMatch && countMatch[1]) {
    influencersNeeded = parseInt(countMatch[1], 10);
  }

  // 4. Parse Compensation & Subtitle
  let compensationPrimary = rawBudget || '$0';
  let compensationSubtitle: string | null = null;

  if (campaignType === 'Paid Collaboration') {
    if (rawBudget.includes('(Negotiable)')) {
      compensationPrimary = rawBudget.replace('(Negotiable)', '').trim();
      compensationSubtitle = 'Negotiable';
    } else {
      compensationSubtitle = 'Fixed Range';
    }
  } else if (campaignType === 'Barter Collaboration') {
    const cleaned = rawBudget.replace(/^Barter:\s*/i, '').trim();
    compensationPrimary = cleaned || 'Product / Stay Gift';
    compensationSubtitle = 'Exchange Only';
  } else if (campaignType === 'Affiliate Partnership') {
    compensationPrimary = rawBudget || 'Performance Commission';
    const trackingMatch = reqText.match(/Tracking Method:\s*([^\n\r]+)/i);
    compensationSubtitle = trackingMatch ? `${trackingMatch[1].trim()}` : 'Commission';
  } else if (campaignType === 'Long Term Ambassador') {
    compensationPrimary = rawBudget || 'Monthly Retainer';
    const durMatch = reqText.match(/Partnership Duration:\s*([^\n\r]+)/i);
    compensationSubtitle = durMatch ? durMatch[1].trim() : 'Ongoing Retainer';
  } else if (campaignType === 'Giveaway Campaign') {
    const cleaned = rawBudget.replace(/^Giveaway Prize:\s*/i, '').trim();
    compensationPrimary = cleaned || 'Prize Package';
    compensationSubtitle = 'Contest Collaboration';
  }

  // 5. Parse Deliverables
  let deliverables: Array<{ type: string; quantity: number } | string> = [];
  if (Array.isArray(raw.deliverables) && raw.deliverables.length > 0) {
    deliverables = raw.deliverables.map((item: any) => {
      if (typeof item === 'string') return item;
      if (item && item.description) return item.description;
      if (item && item.type) return `${item.quantity || 1}x ${item.type}`;
      return '1x Post';
    });
  }

  // 6. Parse Platforms
  let platforms: string[] = [];
  if (Array.isArray(raw.platforms)) {
    platforms = raw.platforms.map((p: any) => (typeof p === 'string' ? p : p.platform)).filter(Boolean);
  } else if (Array.isArray(raw.platform)) {
    platforms = raw.platform.filter(Boolean);
  }
  if (platforms.length === 0) platforms = ['Instagram'];

  return {
    id: raw.id,
    title: raw.title || 'Untitled Campaign',
    description: raw.description || '',
    category: raw.category || 'General',
    niche: raw.niche || (raw.requirements?.niche?.[0] ?? null),
    brandName,
    brandLogo,
    campaignType,
    campaignGoal,
    compensationPrimary,
    compensationSubtitle,
    deliverables,
    platforms,
    location: raw.location || 'Remote / Global',
    deadline: raw.deadline || null,
    duration: raw.duration || null,
    applicantsCount: raw.applicantsCount ?? raw.applicants ?? 0,
    influencersNeeded,
    status: raw.status || 'open',
    raw
  };
}

// --- Status Styling Config ---

export interface CampaignStatusOption {
  value: string;
  label: string;
  icon: React.ReactNode;
  badgeClass: string;
}

export const STATUS_OPTIONS: CampaignStatusOption[] = [
  {
    value: 'open',
    label: 'Open',
    icon: (
      <span className="relative flex h-2 w-2 shrink-0">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
      </span>
    ),
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
  },
  {
    value: 'closing-soon',
    label: 'Closing Soon',
    icon: (
      <span className="relative flex h-2 w-2 shrink-0">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
      </span>
    ),
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
  },
  {
    value: 'featured',
    label: 'Featured',
    icon: <Sparkles className="w-3.5 h-3.5 text-purple-500 shrink-0" />,
    badgeClass: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20'
  },
  {
    value: 'closed',
    label: 'Closed',
    icon: <span className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-500 shrink-0" />,
    badgeClass: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20'
  }
];

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'open':
      return {
        label: 'Open',
        className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
      };
    case 'closing-soon':
      return {
        label: 'Closing Soon',
        className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
      };
    case 'featured':
      return {
        label: 'Featured',
        className: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20'
      };
    case 'closed':
      return {
        label: 'Closed',
        className: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20'
      };
    default:
      return {
        label: status,
        className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
      };
  }
};

// --- Campaign Type Badge Configuration ---

const CAMPAIGN_TYPE_STYLES: Record<
  CampaignTypeKey,
  {
    badgeClass: string;
    glowClass: string;
    borderTop: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  'Paid Collaboration': {
    badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    glowClass: 'from-blue-600 to-indigo-600',
    borderTop: 'bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-600',
    icon: DollarSign
  },
  'Barter Collaboration': {
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    glowClass: 'from-emerald-600 to-teal-600',
    borderTop: 'bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600',
    icon: Gift
  },
  'Affiliate Partnership': {
    badgeClass: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
    glowClass: 'from-violet-600 to-purple-600',
    borderTop: 'bg-gradient-to-r from-violet-500 via-purple-500 to-violet-600',
    icon: Percent
  },
  'Long Term Ambassador': {
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    glowClass: 'from-amber-500 to-orange-500',
    borderTop: 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600',
    icon: Crown
  },
  'Giveaway Campaign': {
    badgeClass: 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20',
    glowClass: 'from-pink-500 to-rose-600',
    borderTop: 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600',
    icon: Sparkles
  }
};

// --- Main CampaignCard Component ---

export function CampaignCard({
  campaign: rawCampaign,
  role,
  isSaved = false,
  hasApplied = false,
  statusUpdating = false,
  onApply,
  onViewDetails,
  onToggleSave,
  onEdit,
  onViewApplications,
  onStatusChange
}: CampaignCardProps) {
  const c = parseCampaign(rawCampaign);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const typeStyle = CAMPAIGN_TYPE_STYLES[c.campaignType] || CAMPAIGN_TYPE_STYLES['Paid Collaboration'];
  const TypeIcon = typeStyle.icon;
  const statusBadge = getStatusBadge(c.status);
  const currentStatusOpt = STATUS_OPTIONS.find((opt) => opt.value === c.status) || {
    value: c.status,
    label: statusBadge.label,
    icon: <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />,
    badgeClass: statusBadge.className
  };

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25 }}
      className={`group relative rounded-3xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] hover:border-[rgb(var(--color-primary))]/40 hover:shadow-2xl hover:shadow-[rgb(var(--color-primary))]/10 transition-all flex flex-col justify-between overflow-hidden ${
        isStatusOpen ? 'z-30' : ''
      }`}
    >
      {/* Dynamic Colored Accent Line at the very top */}
      <div className={`h-1.5 w-full ${typeStyle.borderTop} rounded-t-3xl`} />

      {/* Card Header & Brand Identity */}
      <div className="p-6 pb-4 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          {/* Brand Info */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-[rgb(var(--color-border-light))] flex items-center justify-center font-bold text-lg text-[rgb(var(--color-primary))] shrink-0 overflow-hidden shadow-sm">
              {c.brandLogo ? (
                <img src={c.brandLogo} alt={c.brandName} className="w-full h-full object-cover" />
              ) : (
                c.brandName.slice(0, 2).toUpperCase()
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h4 className="font-bold text-sm text-[rgb(var(--color-text-primary))] truncate">
                  {c.brandName}
                </h4>
                <span className="w-3.5 h-3.5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[9px] shrink-0 font-bold" title="Verified Brand">
                  ✓
                </span>
              </div>
              <p className="text-xs text-[rgb(var(--color-text-secondary))] truncate">
                {c.category} {c.niche && `• ${c.niche}`}
              </p>
            </div>
          </div>

          {/* Right Action: Status Selector for Brands OR Heart Save for Influencers */}
          {role === 'brand' ? (
            <div className="relative flex items-center shrink-0">
              <motion.button
                whileHover={statusUpdating ? {} : { scale: 1.02 }}
                whileTap={statusUpdating ? {} : { scale: 0.98 }}
                type="button"
                disabled={statusUpdating}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsStatusOpen((prev) => !prev);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-all shadow-xs cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${currentStatusOpt.badgeClass} hover:opacity-90`}
                title="Change campaign status"
              >
                {currentStatusOpt.icon}
                <span>{currentStatusOpt.label}</span>
                {statusUpdating ? (
                  <Loader2 className="w-3 h-3 animate-spin text-current ml-0.5" />
                ) : (
                  <ChevronDown
                    className={`w-3 h-3 transition-transform duration-200 ml-0.5 ${
                      isStatusOpen ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </motion.button>

              {/* Status Options Dropdown Menu */}
              <AnimatePresence>
                {isStatusOpen && !statusUpdating && (
                  <>
                    {/* Click-away overlay */}
                    <div
                      className="fixed inset-0 z-40"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsStatusOpen(false);
                      }}
                    />

                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -4 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-48 bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] rounded-2xl shadow-xl z-50 p-1.5 space-y-0.5 overflow-hidden"
                    >
                      <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))] border-b border-[rgb(var(--color-border-light))] mb-1">
                        Select Status
                      </div>

                      {STATUS_OPTIONS.map((opt) => {
                        const isSelected = c.status === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsStatusOpen(false);
                              if (opt.value !== c.status) {
                                onStatusChange?.(opt.value);
                              }
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                              isSelected
                                ? 'bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-primary))] shadow-xs font-bold'
                                : 'text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] hover:bg-[rgb(var(--color-background-tertiary))]/60'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {opt.icon}
                              <span>{opt.label}</span>
                            </div>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-blue-500 shrink-0 font-bold" />
                            )}
                          </button>
                        );
                      })}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${statusBadge.className}`}>
                {statusBadge.label}
              </span>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave?.(c.id);
                }}
                className="p-2 rounded-xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] hover:border-red-400 transition-colors"
                title={isSaved ? 'Remove from saved' : 'Save campaign'}
              >
                <Heart
                  className={`w-4 h-4 transition-colors ${
                    isSaved ? 'fill-red-500 text-red-500' : 'text-[rgb(var(--color-text-tertiary))]'
                  }`}
                />
              </motion.button>
            </div>
          )}
        </div>

        {/* Campaign Type & Goal Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${typeStyle.badgeClass}`}>
            <TypeIcon className="w-3.5 h-3.5" />
            <span>{c.campaignType}</span>
          </span>

          {c.campaignGoal && (
            <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] border border-[rgb(var(--color-border-light))] flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-blue-500" />
              <span>{c.campaignGoal}</span>
            </span>
          )}

          {/* Spots Available Badge */}
          {c.influencersNeeded && (
            <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 ml-auto">
              {c.influencersNeeded} {c.influencersNeeded === 1 ? 'spot' : 'spots'}
            </span>
          )}
        </div>

        {/* Campaign Title & Description */}
        <div className="space-y-1">
          <h3
            onClick={() => onViewDetails?.(rawCampaign)}
            className={`font-bold text-base text-[rgb(var(--color-text-primary))] group-hover:text-[rgb(var(--color-primary))] transition-colors line-clamp-1 ${
              onViewDetails ? 'cursor-pointer' : ''
            }`}
          >
            {c.title}
          </h3>
          <p className="text-xs text-[rgb(var(--color-text-secondary))] line-clamp-2 leading-relaxed">
            {c.description || 'No description provided.'}
          </p>
        </div>
      </div>

      {/* Middle Block: Dynamic Compensation Callout & Deliverables */}
      <div className="px-6 py-2 space-y-3">
        {/* Dynamic Compensation Hero Box */}
        <div className="p-3.5 rounded-2xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] flex items-center justify-between gap-3 shadow-xs">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))]">
              {c.campaignType === 'Barter Collaboration' ? 'Gift / Experience' : 'Compensation'}
            </div>
            <div className="text-base font-extrabold text-[rgb(var(--color-text-primary))] truncate">
              {c.compensationPrimary}
            </div>
          </div>
          {c.compensationSubtitle && (
            <span className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] border border-[rgb(var(--color-border-light))]">
              {c.compensationSubtitle}
            </span>
          )}
        </div>

        {/* Deliverables Cart Chips (if available) */}
        {c.deliverables && c.deliverables.length > 0 && (
          <div>
            <div className="text-[10px] font-bold text-[rgb(var(--color-text-tertiary))] uppercase tracking-wider mb-1.5">
              Deliverables:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {c.deliverables.slice(0, 3).map((item, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-[rgb(var(--color-background-primary))] text-xs font-semibold text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))] flex items-center gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[rgb(var(--color-primary))]" />
                  <span>{typeof item === 'string' ? item : `${item.quantity}x ${item.type}`}</span>
                </span>
              ))}
              {c.deliverables.length > 3 && (
                <span className="px-2 py-1 text-xs text-[rgb(var(--color-text-tertiary))] font-medium">
                  +{c.deliverables.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Platforms Badges */}
        {c.platforms && c.platforms.length > 0 && (
          <div className="flex items-center gap-1.5 pt-1">
            <span className="text-[10px] font-bold text-[rgb(var(--color-text-tertiary))] uppercase tracking-wider mr-1">
              Platforms:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {c.platforms.map((p) => (
                <div
                  key={p}
                  className="px-2 py-1 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] rounded-lg flex items-center gap-1.5 text-xs text-[rgb(var(--color-text-primary))] font-medium"
                >
                  <CampaignPlatformIcon name={p} className="w-3 h-3 text-[rgb(var(--color-text-secondary))]" />
                  <span className="capitalize">{p}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Meta Grid (Location, Applicants / Slots, Deadline) */}
        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[rgb(var(--color-border-light))] text-xs text-[rgb(var(--color-text-secondary))]">
          <div className="flex items-center gap-1.5 truncate" title={`Location: ${c.location}`}>
            <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
            <span className="truncate">{c.location}</span>
          </div>

          <div className="flex items-center gap-1.5 truncate">
            <Users className="w-3.5 h-3.5 text-purple-500 shrink-0" />
            <span className="truncate">
              {role === 'brand'
                ? `${c.applicantsCount} ${c.applicantsCount === 1 ? 'applicant' : 'applicants'}`
                : c.influencersNeeded
                ? `${c.influencersNeeded} wanted`
                : `${c.applicantsCount} applied`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 truncate" title={c.deadline ? `Deadline: ${c.deadline}` : 'Ongoing'}>
            <Calendar className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <span className="truncate">
              {c.deadline
                ? new Date(c.deadline).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric'
                  })
                : c.duration || 'Flexible'}
            </span>
          </div>
        </div>
      </div>

      {/* Card Footer: Role-Specific Actions */}
      <div className="p-4 px-6 bg-[rgb(var(--color-background-tertiary))] border-t border-[rgb(var(--color-border-light))] flex items-center gap-3 rounded-b-3xl">
        {role === 'influencer' ? (
          <>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onViewDetails?.(rawCampaign)}
              className="flex-1 py-2.5 rounded-xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] font-bold text-xs text-[rgb(var(--color-text-primary))] hover:border-[rgb(var(--color-primary))] transition-all flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Details</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: hasApplied ? 1 : 1.02 }}
              whileTap={{ scale: hasApplied ? 1 : 0.98 }}
              onClick={() => {
                if (!hasApplied) onApply?.(rawCampaign);
              }}
              disabled={hasApplied}
              className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm ${
                hasApplied
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 cursor-default'
                  : 'gradient-primary text-white hover:shadow-primary-glow'
              }`}
            >
              {hasApplied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Applied</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Apply Now</span>
                </>
              )}
            </motion.button>
          </>
        ) : (
          <>
            {onViewDetails && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onViewDetails(rawCampaign)}
                className="flex-1 py-2.5 rounded-xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] font-bold text-xs text-[rgb(var(--color-text-primary))] hover:border-[rgb(var(--color-primary))] transition-all flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>View Details</span>
              </motion.button>
            )}

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onEdit?.(rawCampaign)}
              className="px-3.5 py-2.5 rounded-xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] font-bold text-xs text-[rgb(var(--color-text-primary))] hover:border-[rgb(var(--color-primary))] transition-all flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onViewApplications?.(rawCampaign)}
              className="flex-1 py-2.5 rounded-xl gradient-primary text-white font-bold text-xs hover:shadow-primary-glow transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Applications ({c.applicantsCount})</span>
            </motion.button>
          </>
        )}
      </div>
    </motion.div>
  );
}
