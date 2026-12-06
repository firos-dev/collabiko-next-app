import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  DollarSign,
  Gift,
  Percent,
  Crown,
  Sparkles,
  Calendar,
  MapPin,
  Users,
  Target,
  TrendingUp,
  Clock,
  Send,
  Check,
  CheckCircle2,
  ShoppingBag,
  Layers,
  FileText,
  Info,
  Globe,
  Coins,
  ArrowRight,
  Edit
} from 'lucide-react';
import { getCampaign } from '../src/api/campaigns';
import { GIVEAWAY_RULES, type CampaignTypeId } from '../pages/CreateCampaign';
import { PlatformIcon } from '../src/constants/platforms';
export { PlatformIcon };

export interface ParsedDetails {
  id: string;
  title: string;
  description: string;
  category: string;
  niche: string;
  brandName: string;
  brandLogo: string | null;
  status: string;

  // Type & Goal
  campaignType: CampaignTypeId;
  campaignGoal: string;

  // Compensation / Budget
  rawBudget: string;
  isNegotiable: boolean;
  minBudget: string | null;
  maxBudget: string | null;
  currencySymbol: string;
  currencyCode: string;

  // Barter
  barterOfferingType: string | null;
  barterDescription: string | null;

  // Affiliate
  promotedProduct: string | null;
  commissionValue: string | null;
  commissionType: string | null;
  trackingMethod: string | null;

  // Ambassador
  ambassadorDuration: string | null;
  monthlyStructure: string | null;

  // Giveaway
  giveawayRule: string | null;
  giveawayRuleLabel: string | null;
  giveawayPrizeType: string | null;
  giveawayPrizeDescription: string | null;
  isPaidGiveaway: boolean;

  // Demographics
  targetLocation: string | null;
  targetCurrency: string | null;
  targetGender: string | null;
  targetAges: string[];
  targetLanguages: string[];

  // Deliverables & Platforms
  deliverables: Array<{ type: string; quantity: number }>;
  platforms: string[];

  // Logistics
  influencersNeeded: number | null;
  applicantsCount: number;
  startDate: string | null;
  endDate: string | null;
  deadline: string | null;
  duration: string | null;
  location: string;

  // Guidelines
  brandGuidelines: string | null;
  minFollowers: string | null;
  engagementRate: string | null;
}

export function parseFullCampaignDetails(raw: any): ParsedDetails {
  const reqText = typeof raw?.requirements === 'string' ? raw.requirements : '';
  const audText = typeof raw?.targetAudience === 'string' ? raw.targetAudience : '';
  const rawBudget = raw?.budget || '';

  // 1. Detect Campaign Type
  let campaignType: CampaignTypeId = 'Paid Collaboration';
  const typeMatch = reqText.match(/Campaign Type:\s*([^\n\r]+)/i);
  if (typeMatch && typeMatch[1]) {
    const matched = typeMatch[1].trim() as CampaignTypeId;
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
  } else {
    const titleAndDesc = `${raw?.title || ''} ${raw?.description || ''}`.toLowerCase();
    if (titleAndDesc.includes('giveaway')) campaignType = 'Giveaway Campaign';
    else if (titleAndDesc.includes('barter')) campaignType = 'Barter Collaboration';
    else if (titleAndDesc.includes('affiliate')) campaignType = 'Affiliate Partnership';
    else if (titleAndDesc.includes('ambassador')) campaignType = 'Long Term Ambassador';
  }

  // 2. Detect Goal
  let campaignGoal = 'Brand Awareness';
  const goalMatch = reqText.match(/Campaign Goal:\s*([^\n\r]+)/i);
  if (goalMatch && goalMatch[1]) {
    campaignGoal = goalMatch[1].trim();
  } else if (raw?.category) {
    campaignGoal = raw.category;
  }

  // 3. Influencers Needed
  let influencersNeeded: number | null = null;
  const countMatch = reqText.match(/Influencers Needed:\s*(\d+)/i);
  if (countMatch && countMatch[1]) {
    influencersNeeded = parseInt(countMatch[1], 10);
  } else if (raw?.influencersNeeded) {
    influencersNeeded = Number(raw.influencersNeeded);
  }

  // 4. Currency
  let currencyCode = 'USD';
  let currencySymbol = '$';
  const currMatch = audText.match(/Currency:\s*([A-Z]{3})\s*(?:\(([^)]+)\))?/i);
  if (currMatch) {
    currencyCode = currMatch[1];
    if (currMatch[2]) currencySymbol = currMatch[2];
  } else {
    // deduce symbol from budget
    const symMatch = rawBudget.match(/([₹$£€]|CA\$|A\$|AED|S\$|SAR|¥|CHF|R\$|MX\$)/);
    if (symMatch) {
      currencySymbol = symMatch[1];
      if (currencySymbol === '₹') currencyCode = 'INR';
      else if (currencySymbol === '£') currencyCode = 'GBP';
      else if (currencySymbol === '€') currencyCode = 'EUR';
    }
  }

  // 5. Paid Details
  const isNegotiable = rawBudget.includes('(Negotiable)');
  const budgetNumbers = rawBudget.match(/\d[\d,]*/g);
  let minBudget: string | null = null;
  let maxBudget: string | null = null;
  if (budgetNumbers && budgetNumbers.length >= 2) {
    minBudget = budgetNumbers[0].replace(/,/g, '');
    maxBudget = budgetNumbers[1].replace(/,/g, '');
  } else if (budgetNumbers && budgetNumbers.length === 1) {
    minBudget = budgetNumbers[0].replace(/,/g, '');
    maxBudget = budgetNumbers[0].replace(/,/g, '');
  }

  // 6. Barter Details
  let barterOfferingType: string | null = null;
  let barterDescription: string | null = null;
  if (campaignType === 'Barter Collaboration') {
    if (rawBudget.startsWith('Barter:')) {
      barterOfferingType = rawBudget.replace(/^Barter:\s*/i, '').trim();
    }
    const barterDescMatch = reqText.match(/Offering Details:\s*([\s\S]*?)(?=\n[A-Z][a-zA-Z\s]+:|$)/i);
    if (barterDescMatch && barterDescMatch[1]) {
      barterDescription = barterDescMatch[1].trim();
    }
    if (!barterOfferingType) barterOfferingType = 'Product';
  }

  // 7. Affiliate Details
  let promotedProduct: string | null = null;
  let commissionValue: string | null = null;
  let commissionType: string | null = null;
  let trackingMethod: string | null = null;
  if (campaignType === 'Affiliate Partnership') {
    const prodMatch = reqText.match(/Promoting:\s*([^\n\r]+)/i);
    if (prodMatch) promotedProduct = prodMatch[1].trim();

    const commMatch = reqText.match(/Commission:\s*(.*?)\s*\((.*?)\)/i);
    if (commMatch) {
      commissionValue = commMatch[1].trim();
      commissionType = commMatch[2].trim();
    } else {
      const simpleCommMatch = reqText.match(/Commission:\s*([^\n\r]+)/i);
      if (simpleCommMatch) commissionValue = simpleCommMatch[1].trim();
      else if (rawBudget) commissionValue = rawBudget;
    }

    const trackMatch = reqText.match(/Tracking Method:\s*([^\n\r]+)/i);
    if (trackMatch) trackingMethod = trackMatch[1].trim();
  }

  // 8. Long Term Ambassador Details
  let ambassadorDuration: string | null = null;
  let monthlyStructure: string | null = null;
  if (campaignType === 'Long Term Ambassador') {
    const durMatch = reqText.match(/Partnership Duration:\s*([^\n\r]+)/i);
    if (durMatch) {
      ambassadorDuration = durMatch[1].trim();
    } else {
      const budgetDurMatch = rawBudget.match(/\(([^)]*(?:Month|month)[^)]*)\)/);
      if (budgetDurMatch) ambassadorDuration = budgetDurMatch[1].trim();
    }
    const monthMatch = reqText.match(/Monthly Structure:\s*([^\n\r]+)/i);
    if (monthMatch) {
      monthlyStructure = monthMatch[1].trim();
    } else if (rawBudget) {
      monthlyStructure = rawBudget;
    }
  }

  // 9. Giveaway Details
  let giveawayRule: string | null = null;
  let giveawayRuleLabel: string | null = null;
  let giveawayPrizeType: string | null = null;
  let giveawayPrizeDescription: string | null = null;
  let isPaidGiveaway = false;
  if (campaignType === 'Giveaway Campaign') {
    const ruleMatch = reqText.match(/Giveaway Rule:\s*([^\n\r]+)/i);
    if (ruleMatch) {
      giveawayRule = ruleMatch[1].trim();
      const matchedRuleConfig = GIVEAWAY_RULES.find((r) => r.id === giveawayRule);
      if (matchedRuleConfig) {
        giveawayRuleLabel = matchedRuleConfig.label;
        isPaidGiveaway = matchedRuleConfig.isPaid;
      } else {
        giveawayRuleLabel = giveawayRule;
        isPaidGiveaway = (giveawayRule || '').toLowerCase().includes('payment');
      }
    }

    if (rawBudget.startsWith('Giveaway Prize:')) {
      giveawayPrizeType = rawBudget.replace(/^Giveaway Prize:\s*/i, '').trim();
    } else if (rawBudget.includes('+')) {
      const parts = rawBudget.split('+');
      giveawayPrizeType = parts[1]?.trim() || 'Prize Package';
      isPaidGiveaway = true;
    } else {
      giveawayPrizeType = rawBudget || 'Product / Experience Prize';
    }

    const prizeDescMatch = reqText.match(/Prize Details:\s*([\s\S]*?)(?=\n[A-Z][a-zA-Z\s]+:|$)/i);
    if (prizeDescMatch && prizeDescMatch[1]) {
      giveawayPrizeDescription = prizeDescMatch[1].trim();
    }
  }

  // 10. Brand Guidelines
  let brandGuidelines: string | null = null;
  const guideMatch = reqText.match(/Brand Guidelines:\s*([\s\S]*?)(?=\n[A-Z][a-zA-Z\s]+:|$)/i);
  if (guideMatch && guideMatch[1]) {
    brandGuidelines = guideMatch[1].trim();
  }

  // 11. Demographics & Target Audience
  let targetLocation: string | null = null;
  const locMatch = audText.match(/Location:\s*([^•\n]+)/i);
  if (locMatch) targetLocation = locMatch[1].trim();
  else if (raw?.location) targetLocation = raw.location;

  let targetCurrency: string | null = null;
  if (currMatch) targetCurrency = `${currencyCode} (${currencySymbol})`;

  let targetGender: string | null = null;
  const genMatch = audText.match(/Gender:\s*([^•\n]+)/i);
  if (genMatch) targetGender = genMatch[1].trim();

  let targetAges: string[] = [];
  const ageMatch = audText.match(/Age:\s*([^•\n]+)/i);
  if (ageMatch) {
    targetAges = ageMatch[1].split(',').map((s: string) => s.trim()).filter(Boolean);
  }

  let targetLanguages: string[] = [];
  const langMatch = audText.match(/Language:\s*([^•\n]+)/i);
  if (langMatch) {
    targetLanguages = langMatch[1].split(',').map((s: string) => s.trim()).filter(Boolean);
  }

  // 12. Deliverables
  let deliverables: Array<{ type: string; quantity: number }> = [];
  if (Array.isArray(raw?.deliverables) && raw.deliverables.length > 0) {
    deliverables = raw.deliverables.map((item: any) => {
      const text = typeof item === 'string' ? item : item.description || item.type || '1x Post';
      const parsedMatch = text.match(/^(\d+)x\s*(.*)$/i);
      if (parsedMatch) {
        return {
          quantity: parseInt(parsedMatch[1], 10) || 1,
          type: parsedMatch[2].trim()
        };
      }
      return { quantity: 1, type: text };
    });
  } else if (raw?.contentType) {
    deliverables = [{ quantity: 1, type: raw.contentType }];
  }

  // 13. Platforms
  let platforms: string[] = [];
  if (Array.isArray(raw?.platforms)) {
    platforms = raw.platforms.map((p: any) => (typeof p === 'string' ? p : p.platform)).filter(Boolean);
  } else if (Array.isArray(raw?.platform)) {
    platforms = raw.platform.filter(Boolean);
  }
  if (platforms.length === 0) platforms = ['Instagram'];

  // 14. Dates & Duration
  const startDate = raw?.startDate ? String(raw.startDate).slice(0, 10) : null;
  const endDate = raw?.endDate ? String(raw.endDate).slice(0, 10) : null;
  const deadline = raw?.deadline ? String(raw.deadline).slice(0, 10) : null;
  let duration = raw?.duration || null;
  if (!duration && startDate && endDate) {
    const diffDays = Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 0) {
      duration = `${diffDays} Days`;
    }
  }

  // 15. Creator criteria (Min followers & engagement)
  const minFollowers = raw?.minFollowers && raw.minFollowers !== '—' && raw.minFollowers !== '0' ? raw.minFollowers : null;
  const engagementRate = raw?.engagementRequirement && raw.engagementRequirement !== '—' ? raw.engagementRequirement : null;

  return {
    id: raw?.id || '',
    title: raw?.title || 'Campaign Details',
    description: raw?.description || '',
    category: raw?.category || 'General',
    niche: raw?.niche || (raw?.requirements?.niche?.[0] ?? raw?.category ?? 'General'),
    brandName: raw?.brand?.brandName || raw?.brandName || 'Brand',
    brandLogo: raw?.brand?.logoUrl || raw?.brandLogo || null,
    status: raw?.status || 'open',

    campaignType,
    campaignGoal,

    rawBudget,
    isNegotiable,
    minBudget,
    maxBudget,
    currencyCode,
    currencySymbol,

    barterOfferingType,
    barterDescription,

    promotedProduct,
    commissionValue,
    commissionType,
    trackingMethod,

    ambassadorDuration,
    monthlyStructure,

    giveawayRule,
    giveawayRuleLabel,
    giveawayPrizeType,
    giveawayPrizeDescription,
    isPaidGiveaway,

    targetLocation,
    targetCurrency,
    targetGender,
    targetAges,
    targetLanguages,

    deliverables,
    platforms,

    influencersNeeded,
    applicantsCount: raw?.applicantsCount ?? raw?.applicants ?? 0,
    startDate,
    endDate,
    deadline,
    duration,
    location: targetLocation || raw?.location || 'Remote / Global',

    brandGuidelines,
    minFollowers,
    engagementRate
  };
}

// Styling metadata per campaign type
const TYPE_CONFIG: Record<
  CampaignTypeId,
  {
    badge: string;
    gradient: string;
    border: string;
    bgAccent: string;
    icon: React.ComponentType<{ className?: string }>;
    accentColor: string;
    tagline: string;
  }
> = {
  'Paid Collaboration': {
    badge: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    gradient: 'from-blue-600 to-indigo-600',
    border: 'border-blue-500/30',
    bgAccent: 'bg-blue-500/5 dark:bg-blue-950/20',
    icon: DollarSign,
    accentColor: 'text-blue-600 dark:text-blue-400',
    tagline: 'Standard Monetary Compensation'
  },
  'Barter Collaboration': {
    badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    gradient: 'from-emerald-600 to-teal-600',
    border: 'border-emerald-500/30',
    bgAccent: 'bg-emerald-500/5 dark:bg-emerald-950/20',
    icon: Gift,
    accentColor: 'text-emerald-600 dark:text-emerald-400',
    tagline: 'Product / Experience Exchange'
  },
  'Affiliate Partnership': {
    badge: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
    gradient: 'from-violet-600 to-purple-600',
    border: 'border-violet-500/30',
    bgAccent: 'bg-violet-500/5 dark:bg-violet-950/20',
    icon: Percent,
    accentColor: 'text-violet-600 dark:text-violet-400',
    tagline: 'Performance Commission Model'
  },
  'Long Term Ambassador': {
    badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    gradient: 'from-amber-500 to-orange-600',
    border: 'border-amber-500/30',
    bgAccent: 'bg-amber-500/5 dark:bg-amber-950/20',
    icon: Crown,
    accentColor: 'text-amber-600 dark:text-amber-400',
    tagline: 'Multi-Month Ongoing Retainer'
  },
  'Giveaway Campaign': {
    badge: 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20',
    gradient: 'from-pink-500 to-rose-600',
    border: 'border-pink-500/30',
    bgAccent: 'bg-pink-500/5 dark:bg-pink-950/20',
    icon: Sparkles,
    accentColor: 'text-pink-600 dark:text-pink-400',
    tagline: 'Audience Engagement & Contest'
  }
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'open':
      return (
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Open
        </span>
      );
    case 'closing-soon':
      return (
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          Closing Soon
        </span>
      );
    case 'featured':
      return (
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-purple-500" />
          Featured
        </span>
      );
    case 'closed':
      return (
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border border-zinc-500/20">
          Closed
        </span>
      );
    default:
      return (
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
          {status}
        </span>
      );
  }
};

export interface CampaignDetailsModalProps {
  isOpen: boolean;
  campaign: any;
  hasApplied?: boolean;
  role?: 'brand' | 'influencer';
  onClose: () => void;
  onApply?: (campaign: any) => void;
  onEdit?: (campaign: any) => void;
  onViewApplications?: (campaign: any) => void;
}

export function CampaignDetailsModal({
  isOpen,
  campaign,
  hasApplied = false,
  role = 'influencer',
  onClose,
  onApply,
  onEdit,
  onViewApplications
}: CampaignDetailsModalProps) {
  const [enrichedCampaign, setEnrichedCampaign] = useState<any>(campaign);

  // Background fetch full campaign details if opened with list preview
  useEffect(() => {
    if (!isOpen || !campaign?.id) return;
    setEnrichedCampaign(campaign);
    let isCancelled = false;

    getCampaign(campaign.id)
      .then((full) => {
        if (!isCancelled && full) {
          setEnrichedCampaign((prev: any) => ({
            ...prev,
            ...full,
            rawCampaign: full
          }));
        }
      })
      .catch(() => {
        // Fall back gracefully to existing campaign prop
      });

    return () => {
      isCancelled = true;
    };
  }, [isOpen, campaign?.id]);

  if (!isOpen || !campaign) return null;

  const data = parseFullCampaignDetails(enrichedCampaign?.rawCampaign || enrichedCampaign);
  const typeStyle = TYPE_CONFIG[data.campaignType] || TYPE_CONFIG['Paid Collaboration'];
  const TypeIcon = typeStyle.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 md:p-6"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 15 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-[rgb(var(--color-background-secondary))] rounded-2xl sm:rounded-3xl border border-[rgb(var(--color-border-light))] w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
        >
          {/* Sticky Header */}
          <div className="sticky top-0 bg-[rgb(var(--color-background-secondary))]/95 backdrop-blur border-b border-[rgb(var(--color-border-light))] px-6 sm:px-8 py-5 z-20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${typeStyle.gradient} flex items-center justify-center text-white shadow-sm`}>
                <TypeIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[rgb(var(--color-text-primary))]">
                  Campaign Details
                </h2>
                <p className="text-xs text-[rgb(var(--color-text-secondary))]">
                  {data.campaignType} • {data.brandName}
                </p>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="p-2 hover:bg-[rgb(var(--color-background-tertiary))] rounded-xl text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </motion.button>
          </div>

          {/* Scrollable Body */}
          <div className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1">
            {/* 1. Brand & Header Card */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950/40 dark:to-purple-950/40 border border-[rgb(var(--color-border-light))] flex items-center justify-center text-2xl overflow-hidden flex-shrink-0 shadow-xs">
                    {data.brandLogo ? (
                      <img src={data.brandLogo} alt={data.brandName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-bold text-blue-600 dark:text-blue-400">
                        {data.brandName.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg sm:text-xl font-bold text-[rgb(var(--color-text-primary))]">
                        {data.brandName}
                      </h3>
                      <CheckCircle2 className="w-4 h-4 text-blue-500 fill-blue-500/20" />
                    </div>
                    <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))] font-medium">
                      {data.niche || data.category}
                    </p>
                  </div>
                </div>

                {/* Status & Badges */}
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${typeStyle.badge}`}>
                    {data.campaignType}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-secondary))] border border-[rgb(var(--color-border-light))] flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-blue-500" />
                    <span>{data.campaignGoal}</span>
                  </span>
                  {getStatusBadge(data.status)}
                </div>
              </div>

              {/* Title & Description */}
              <div className="pt-2 border-t border-[rgb(var(--color-border-light))] space-y-2">
                <h1 className="text-xl sm:text-2xl font-bold text-[rgb(var(--color-text-primary))] leading-snug">
                  {data.title}
                </h1>
                <p className="text-sm text-[rgb(var(--color-text-secondary))] leading-relaxed whitespace-pre-line">
                  {data.description || 'No additional campaign description provided.'}
                </p>
              </div>
            </div>

            {/* 2. Dynamic Campaign Type Highlight Card */}
            {/* === A. PAID COLLABORATION === */}
            {data.campaignType === 'Paid Collaboration' && (
              <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-500/5 via-indigo-500/5 to-transparent border border-blue-500/20 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-xs">
                      <DollarSign className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[rgb(var(--color-text-primary))]">
                        Compensation & Budget Structure
                      </h4>
                      <p className="text-xs text-[rgb(var(--color-text-secondary))]">
                        Monetary payout provided upon successful post deliverables
                      </p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    data.isNegotiable
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                      : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                  }`}>
                    {data.isNegotiable ? 'Negotiable' : 'Fixed Range'}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-blue-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))]">
                      Creator Compensation Range
                    </span>
                    <div className="text-2xl font-black text-blue-600 dark:text-blue-400 tracking-tight">
                      {data.minBudget && data.maxBudget
                        ? `${data.currencySymbol}${Number(data.minBudget).toLocaleString()} - ${data.currencySymbol}${Number(data.maxBudget).toLocaleString()} ${data.currencyCode}`
                        : data.rawBudget || `${data.currencySymbol}0`}
                    </div>
                  </div>
                  {data.isNegotiable && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 px-3 py-1.5 rounded-lg border border-amber-500/20 font-medium">
                      💡 Counter-proposals accepted during application
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* === B. BARTER COLLABORATION === */}
            {data.campaignType === 'Barter Collaboration' && (
              <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-500/5 via-teal-500/5 to-transparent border border-emerald-500/20 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 flex items-center justify-center text-white shadow-xs">
                      <Gift className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[rgb(var(--color-text-primary))]">
                        Barter Offering Provided
                      </h4>
                      <p className="text-xs text-[rgb(var(--color-text-secondary))]">
                        Free product, service, or experience package influencers receive
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    Product / Experience Exchange
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-emerald-500/20 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))]">
                      Offering Type:
                    </span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                      {data.barterOfferingType || 'Complimentary Product/Service'}
                    </span>
                  </div>

                  {data.barterDescription ? (
                    <div>
                      <span className="text-xs font-semibold text-[rgb(var(--color-text-tertiary))] block mb-1">
                        Offering Specifications & Package Inclusions:
                      </span>
                      <p className="text-sm text-[rgb(var(--color-text-primary))] leading-relaxed bg-[rgb(var(--color-background-tertiary))] p-3 rounded-lg border border-[rgb(var(--color-border-light))] whitespace-pre-line">
                        {data.barterDescription}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-[rgb(var(--color-text-secondary))] italic">
                      The brand will provide free items or service access for the collaboration.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* === C. AFFILIATE PARTNERSHIP === */}
            {data.campaignType === 'Affiliate Partnership' && (
              <div className="p-6 rounded-2xl bg-gradient-to-br from-violet-500/5 via-purple-500/5 to-transparent border border-violet-500/20 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 flex items-center justify-center text-white shadow-xs">
                      <Percent className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[rgb(var(--color-text-primary))]">
                        Affiliate Commission & Tracking Model
                      </h4>
                      <p className="text-xs text-[rgb(var(--color-text-secondary))]">
                        Performance-driven compensation earned per sale or conversion
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
                    Commission Based
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Promoting */}
                  <div className="p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-violet-500/20 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))] flex items-center gap-1.5">
                      <ShoppingBag className="w-3.5 h-3.5 text-violet-500" />
                      Promoting
                    </span>
                    <p className="text-sm font-bold text-[rgb(var(--color-text-primary))] truncate" title={data.promotedProduct || 'Product / Service'}>
                      {data.promotedProduct || 'Brand Product / Service'}
                    </p>
                  </div>

                  {/* Commission */}
                  <div className="p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-violet-500/20 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))] flex items-center gap-1.5">
                      <Percent className="w-3.5 h-3.5 text-violet-500" />
                      Commission Rate
                    </span>
                    <p className="text-sm font-extrabold text-violet-600 dark:text-violet-400">
                      {data.commissionValue || data.rawBudget || 'Standard Commission'}
                      {data.commissionType && (
                        <span className="text-xs font-normal text-[rgb(var(--color-text-secondary))] ml-1">
                          ({data.commissionType})
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Tracking Method */}
                  <div className="p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-violet-500/20 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))] flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-violet-500" />
                      Tracking Method
                    </span>
                    <p className="text-sm font-bold text-[rgb(var(--color-text-primary))]">
                      {data.trackingMethod || 'Affiliate Link / Code'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* === D. LONG TERM AMBASSADOR === */}
            {data.campaignType === 'Long Term Ambassador' && (
              <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-500/5 via-orange-500/5 to-transparent border border-amber-500/20 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-xs">
                      <Crown className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[rgb(var(--color-text-primary))]">
                        Ambassador Contract & Monthly Retainer
                      </h4>
                      <p className="text-xs text-[rgb(var(--color-text-secondary))]">
                        Multi-month brand ambassadorship with regular recurring payouts
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    Ongoing Retainer
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-amber-500/20 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-amber-500" />
                      Contract Duration
                    </span>
                    <p className="text-base font-bold text-[rgb(var(--color-text-primary))]">
                      {data.ambassadorDuration || data.duration || 'Multi-Month Term'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-amber-500/20 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))] flex items-center gap-1.5">
                      <Coins className="w-3.5 h-3.5 text-amber-500" />
                      Monthly Retainer Payout
                    </span>
                    <p className="text-base font-extrabold text-amber-600 dark:text-amber-400">
                      {data.monthlyStructure || data.rawBudget || `${data.currencySymbol}1,000 - ${data.currencySymbol}2,500/month`}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
                  <Info className="w-4 h-4 flex-shrink-0 text-amber-600" />
                  <span>
                    Ambassadors collaborate closely with the marketing team on monthly content schedules and exclusive brand representation.
                  </span>
                </div>
              </div>
            )}

            {/* === E. GIVEAWAY CAMPAIGN === */}
            {data.campaignType === 'Giveaway Campaign' && (
              <div className="p-6 rounded-2xl bg-gradient-to-br from-pink-500/5 via-rose-500/5 to-transparent border border-pink-500/20 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-r from-pink-500 to-rose-600 flex items-center justify-center text-white shadow-xs">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[rgb(var(--color-text-primary))]">
                        Giveaway Campaign Rules & Prizes
                      </h4>
                      <p className="text-xs text-[rgb(var(--color-text-secondary))]">
                        Contest entry mechanics and prize fulfillment details
                      </p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    data.isPaidGiveaway
                      ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                      : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                  }`}>
                    {data.isPaidGiveaway ? 'Paid + Prize Giveaway' : 'Barter / Prize Only'}
                  </span>
                </div>

                <div className="space-y-3">
                  {/* Rule Banner */}
                  <div className="p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-pink-500/20 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))]">
                      Giveaway Participation Rule:
                    </span>
                    <p className="text-sm font-bold text-[rgb(var(--color-text-primary))] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-pink-500" />
                      {data.giveawayRuleLabel || data.giveawayRule || 'Follow Brand + Influencer Collaboration'}
                    </p>
                  </div>

                  {/* Prize Details & Compensation Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-pink-500/20 space-y-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))]">
                        Prize Offering:
                      </span>
                      <p className="text-sm font-bold text-pink-600 dark:text-pink-400">
                        {data.giveawayPrizeType || 'Contest Prize Package'}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-pink-500/20 space-y-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))]">
                        Creator Fee / Payout:
                      </span>
                      <p className="text-sm font-bold text-[rgb(var(--color-text-primary))]">
                        {data.isPaidGiveaway
                          ? data.minBudget && data.maxBudget
                            ? `${data.currencySymbol}${Number(data.minBudget).toLocaleString()} - ${data.currencySymbol}${Number(data.maxBudget).toLocaleString()} Cash Fee`
                            : data.rawBudget
                          : 'Barter (Prize / Gift Package only)'}
                      </p>
                    </div>
                  </div>

                  {data.giveawayPrizeDescription && (
                    <div className="p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-pink-500/20 space-y-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))]">
                        Winner Selection Terms & Prize Description:
                      </span>
                      <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))] leading-relaxed whitespace-pre-line">
                        {data.giveawayPrizeDescription}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 3. Key Logistics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-5 rounded-2xl bg-[rgb(var(--color-background-tertiary))] border border-[rgb(var(--color-border-light))]">
              {/* Location */}
              <div className="space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-red-500" />
                  Target Location
                </span>
                <p className="text-sm font-bold text-[rgb(var(--color-text-primary))] truncate" title={data.location}>
                  {data.location}
                </p>
              </div>

              {/* Creators Wanted */}
              <div className="space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-purple-500" />
                  Spots / Capacity
                </span>
                <p className="text-sm font-bold text-[rgb(var(--color-text-primary))]">
                  {data.influencersNeeded ? `${data.influencersNeeded} creators needed` : 'Multiple spots open'}
                </p>
              </div>

              {/* Applicants */}
              <div className="space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))] flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                  Applications
                </span>
                <p className="text-sm font-bold text-[rgb(var(--color-text-primary))]">
                  {data.applicantsCount} {data.applicantsCount === 1 ? 'applicant' : 'applicants'}
                </p>
              </div>

              {/* Deadline */}
              <div className="space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-500" />
                  Deadline
                </span>
                <p className="text-sm font-bold text-[rgb(var(--color-text-primary))]">
                  {data.deadline
                    ? new Date(data.deadline).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })
                    : data.duration || 'Open / Ongoing'}
                </p>
              </div>
            </div>

            {/* 4. Timeline Dates (if available) */}
            {(data.startDate || data.endDate) && (
              <div className="p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-500" />
                  <span>
                    <strong>Campaign Schedule:</strong>{' '}
                    {data.startDate ? new Date(data.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Immediate'}{' '}
                    to{' '}
                    {data.endDate ? new Date(data.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'TBD'}
                  </span>
                </div>
                {data.duration && (
                  <span className="px-2.5 py-1 rounded-lg bg-[rgb(var(--color-background-tertiary))] font-semibold text-[rgb(var(--color-text-primary))] text-xs">
                    ⏳ Duration: {data.duration}
                  </span>
                )}
              </div>
            )}

            {/* 5. Expected Content Deliverables */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h5 className="font-bold text-sm sm:text-base text-[rgb(var(--color-text-primary))] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[rgb(var(--color-primary))]" />
                  Expected Content Deliverables per Creator
                </h5>
                <span className="text-xs text-[rgb(var(--color-text-tertiary))] font-medium">
                  {data.deliverables.length} item{data.deliverables.length === 1 ? '' : 's'}
                </span>
              </div>

              {data.deliverables.length > 0 ? (
                <div className="flex flex-wrap gap-2.5">
                  {data.deliverables.map((item, idx) => (
                    <div
                      key={idx}
                      className="px-3.5 py-2 rounded-xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] shadow-xs flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[rgb(var(--color-text-primary))]"
                    >
                      <span className="w-5 h-5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center text-xs font-black">
                        {item.quantity}x
                      </span>
                      <span>{item.type}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-[rgb(var(--color-background-tertiary))] text-xs text-[rgb(var(--color-text-secondary))] italic">
                  Standard sponsored post deliverables as agreed upon application.
                </div>
              )}
            </div>

            {/* 6. Platforms Required */}
            <div className="space-y-3">
              <h5 className="font-bold text-sm sm:text-base text-[rgb(var(--color-text-primary))]">
                Platforms Required
              </h5>
              <div className="flex flex-wrap gap-2.5">
                {data.platforms.map((platform) => (
                  <div
                    key={platform}
                    className="px-4 py-2 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] rounded-xl flex items-center gap-2 text-xs sm:text-sm font-semibold text-[rgb(var(--color-text-primary))] shadow-xs"
                  >
                    <PlatformIcon name={platform} className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span className="capitalize">{platform}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 7. Target Demographics & Requirements */}
            <div className="p-5 rounded-2xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] space-y-4">
              <h5 className="font-bold text-sm sm:text-base text-[rgb(var(--color-text-primary))] flex items-center gap-2">
                <Target className="w-4 h-4 text-purple-500" />
                Target Audience & Creator Demographics
              </h5>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs sm:text-sm">
                {/* Location & Currency */}
                <div className="space-y-1">
                  <span className="text-xs text-[rgb(var(--color-text-tertiary))] font-medium">Location & Currency</span>
                  <p className="font-semibold text-[rgb(var(--color-text-primary))]">
                    📍 {data.targetLocation || data.location}
                  </p>
                  <p className="text-xs text-[rgb(var(--color-text-secondary))]">
                    💰 Preferred: {data.targetCurrency || `${data.currencyCode} (${data.currencySymbol})`}
                  </p>
                </div>

                {/* Gender & Age */}
                <div className="space-y-1">
                  <span className="text-xs text-[rgb(var(--color-text-tertiary))] font-medium">Audience Demographics</span>
                  <p className="font-semibold text-[rgb(var(--color-text-primary))]">
                    👥 Gender: {data.targetGender || 'Any / All'}
                  </p>
                  <p className="text-xs text-[rgb(var(--color-text-secondary))]">
                    🎂 Age: {data.targetAges.length > 0 ? data.targetAges.join(', ') : 'Open to all age groups'}
                  </p>
                </div>

                {/* Languages & Niche */}
                <div className="space-y-1">
                  <span className="text-xs text-[rgb(var(--color-text-tertiary))] font-medium">Languages & Niche</span>
                  <p className="font-semibold text-[rgb(var(--color-text-primary))]">
                    🗣️ {data.targetLanguages.length > 0 ? data.targetLanguages.join(', ') : 'Any Language'}
                  </p>
                  <p className="text-xs text-[rgb(var(--color-text-secondary))]">
                    🏷️ {data.niche}
                  </p>
                </div>
              </div>

              {/* Creator Metric Criteria (if specified) */}
              {(data.minFollowers || data.engagementRate) && (
                <div className="pt-3 border-t border-[rgb(var(--color-border-light))] flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                  {data.minFollowers && (
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-500" />
                      <span className="text-[rgb(var(--color-text-secondary))]">Min Followers:</span>
                      <span className="font-bold text-[rgb(var(--color-text-primary))]">{data.minFollowers}</span>
                    </div>
                  )}
                  {data.engagementRate && (
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-green-500" />
                      <span className="text-[rgb(var(--color-text-secondary))]">Min Engagement Rate:</span>
                      <span className="font-bold text-[rgb(var(--color-text-primary))]">{data.engagementRate}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 8. Brand Guidelines / Special Instructions */}
            {data.brandGuidelines && (
              <div className="p-5 rounded-2xl bg-amber-500/5 dark:bg-amber-950/20 border border-amber-500/20 space-y-2">
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-xs uppercase tracking-wider">
                  <FileText className="w-4 h-4" />
                  Brand Creative Guidelines & Instructions
                </div>
                <p className="text-sm text-[rgb(var(--color-text-primary))] leading-relaxed whitespace-pre-line">
                  {data.brandGuidelines}
                </p>
              </div>
            )}
          </div>

          {/* Sticky Bottom Actions */}
          <div className="sticky bottom-0 bg-[rgb(var(--color-background-secondary))]/95 backdrop-blur border-t border-[rgb(var(--color-border-light))] px-6 sm:px-8 py-4 z-20 flex items-center justify-end gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onClose}
              className="px-5 py-3 rounded-xl border border-[rgb(var(--color-border-medium))] bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] font-bold text-sm transition-all"
            >
              Close
            </motion.button>

            {role === 'brand' ? (
              <>
                {onViewApplications && (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      onClose();
                      onViewApplications(enrichedCampaign?.rawCampaign || enrichedCampaign);
                    }}
                    className="px-6 py-3 rounded-xl font-bold text-sm transition-all flex items-center gap-2 shadow-xs border border-[rgb(var(--color-border-medium))] bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-primary))] hover:border-[rgb(var(--color-primary))]"
                  >
                    <Users className="w-4 h-4 text-purple-500" />
                    <span>Applications ({data.applicantsCount})</span>
                  </motion.button>
                )}
                {onEdit && (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      onClose();
                      onEdit(enrichedCampaign?.rawCampaign || enrichedCampaign);
                    }}
                    className="px-8 py-3 rounded-xl font-bold text-sm transition-all flex items-center gap-2 shadow-sm gradient-primary text-white hover:shadow-primary-glow"
                  >
                    <Edit className="w-4 h-4" />
                    <span>Edit Campaign</span>
                  </motion.button>
                )}
              </>
            ) : onApply ? (
              <motion.button
                type="button"
                whileHover={{ scale: hasApplied ? 1 : 1.02 }}
                whileTap={{ scale: hasApplied ? 1 : 0.98 }}
                onClick={() => {
                  if (!hasApplied) {
                    onApply(enrichedCampaign?.rawCampaign || enrichedCampaign);
                  }
                }}
                disabled={hasApplied}
                className={`px-8 py-3 rounded-xl font-bold text-sm transition-all flex items-center gap-2 shadow-sm ${
                  hasApplied
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 cursor-default'
                    : 'gradient-primary text-white hover:shadow-primary-glow'
                }`}
              >
                {hasApplied ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Applied</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Apply for this Campaign</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            ) : null}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
