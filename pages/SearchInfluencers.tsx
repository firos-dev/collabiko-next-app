import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  MapPin,
  Users,
  TrendingUp,
  Star,
  ChevronDown,
  CheckCircle,
  Sparkles,
  LayoutGrid,
  List,
  MessageSquare,
  ArrowRight,
  X,
  Send,
  Heart,
  SlidersHorizontal,
  RotateCcw,
  Eye,
  Target,
} from 'lucide-react';
import { DashboardHeader } from '../components/DashboardHeader';
import { BrandPageHeader } from '../components/BrandPageHeader';
import { InfluencerAvatar } from '../components/InfluencerAvatar';
import { listInfluencers, type ApiInfluencer } from '../src/api/influencers';
import { getMyBrandCampaigns, type ApiCampaign } from '../src/api/campaigns';
import { sendMessage } from '../src/api/messages';
import { ApiError } from '../src/api/http';
import {
  SOCIAL_PLATFORMS,
  PlatformIcon,
  normalizePlatformName,
  normalizePlatformId,
} from '../src/constants/platforms';

interface SearchInfluencersProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export interface InfluencerItem {
  id: string;
  userId: string;
  name: string;
  username: string;
  avatar: string;
  coverImage?: string;
  niches: string[];
  primaryNiche: string;
  location: string;
  followers: string;
  rawFollowers: number;
  engagement: string;
  rawEngagement: number;
  platforms: Array<{ platform: string; followers?: string; engagementRate?: string }>;
  rating: number;
  reviewsCount: number;
  collaborationsCount: number;
  verified: boolean;
  priceRange: string;
  bio?: string;
  website?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseFollowersCount(val?: string | null): number {
  if (!val) return 0;
  const s = String(val).trim().toUpperCase();
  if (s.endsWith('M')) {
    return parseFloat(s.slice(0, -1)) * 1_000_000;
  }
  if (s.endsWith('K')) {
    return parseFloat(s.slice(0, -1)) * 1_000;
  }
  const clean = s.replace(/,/g, '');
  const n = parseFloat(clean);
  return isNaN(n) ? 0 : n;
}

function parseEngagementRate(val?: string | null): number {
  if (!val) return 0;
  const s = String(val).replace(/%/g, '').trim();
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

function formatFollowers(raw?: string | number | null): string {
  if (!raw) return '—';
  const str = String(raw).trim();
  if (/[kmb]$/i.test(str)) return str;
  const num = Number(str.replace(/,/g, ''));
  if (isNaN(num)) return str;
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (num >= 1_000) return (num / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(num);
}

function getBannerGradient(niche?: string): string {
  switch (niche?.toLowerCase()) {
    case 'tech & gaming':
      return 'from-blue-600 via-indigo-600 to-cyan-500';
    case 'fashion & lifestyle':
      return 'from-pink-500 via-rose-500 to-amber-400';
    case 'beauty & makeup':
      return 'from-purple-500 via-fuchsia-500 to-pink-500';
    case 'fitness & health':
      return 'from-emerald-500 via-teal-500 to-cyan-600';
    case 'travel & adventure':
      return 'from-amber-500 via-orange-500 to-rose-500';
    case 'food & cooking':
      return 'from-orange-500 via-amber-500 to-yellow-500';
    case 'business & finance':
      return 'from-slate-700 via-blue-800 to-indigo-900';
    case 'entertainment':
      return 'from-violet-600 via-purple-600 to-pink-600';
    default:
      return 'from-blue-600 via-indigo-500 to-purple-600';
  }
}

function mapApiToInfluencer(a: ApiInfluencer): InfluencerItem {
  const name =
    [a.user?.firstName, a.user?.lastName].filter(Boolean).join(' ') || a.username || 'Creator';
  const allNiches = (a.niches?.map((n) => n.niche) || []).filter(Boolean);
  const primaryNiche = allNiches[0] || 'General';

  // Compute total followers (fallback to sum of platforms if totalFollowers not provided)
  let rawFollowers = parseFollowersCount(a.totalFollowers);
  let formattedFollowers = a.totalFollowers || '';
  if (!rawFollowers && a.platforms && a.platforms.length > 0) {
    let sum = 0;
    for (const p of a.platforms) {
      if (p.followers) sum += parseFollowersCount(p.followers);
    }
    if (sum > 0) {
      rawFollowers = sum;
      formattedFollowers = formatFollowers(sum);
    }
  }
  if (!formattedFollowers) formattedFollowers = '—';

  const rawEngagement = parseEngagementRate(a.avgEngagement);
  const formattedEngagement = a.avgEngagement ? `${a.avgEngagement}%` : '—';

  return {
    id: a.id,
    userId: a.user?.id || a.id,
    name,
    username: a.username ? (a.username.startsWith('@') ? a.username : `@${a.username}`) : '',
    avatar: a.user?.avatarUrl || '',
    coverImage: a.coverImageUrl || undefined,
    niches: allNiches.length > 0 ? allNiches : ['General'],
    primaryNiche,
    location: a.location || 'Location unlisted',
    followers: formattedFollowers,
    rawFollowers,
    engagement: formattedEngagement,
    rawEngagement,
    platforms: (a.platforms || []).filter((p) => p.platform),
    rating: a.rating ? parseFloat(String(a.rating)) : 4.8,
    reviewsCount: a.reviewsCount || 0,
    collaborationsCount: a.collaborationsCount || 0,
    verified: !!a.verified,
    priceRange: a.priceRange || 'Contact for rates',
    bio: a.bio || undefined,
    website: a.website || undefined,
  };
}

const NICHES = [
  'All',
  'Fashion & Lifestyle',
  'Tech & Gaming',
  'Beauty & Makeup',
  'Fitness & Health',
  'Travel & Adventure',
  'Food & Cooking',
  'Business & Finance',
  'Entertainment',
];

const FOLLOWER_RANGES = [
  { id: 'All', label: 'All Audience Sizes', min: 0, max: Infinity },
  { id: 'nano', label: 'Nano (< 10K)', min: 0, max: 10_000 },
  { id: 'micro', label: 'Micro (10K - 50K)', min: 10_000, max: 50_000 },
  { id: 'mid', label: 'Mid-Tier (50K - 200K)', min: 50_000, max: 200_000 },
  { id: 'macro', label: 'Macro (200K - 1M)', min: 200_000, max: 1_000_000 },
  { id: 'mega', label: 'Mega (1M+)', min: 1_000_000, max: Infinity },
];

const ENGAGEMENT_RANGES = [
  { id: 'All', label: 'All Engagement Rates', min: 0 },
  { id: '2plus', label: 'High (2%+)', min: 2 },
  { id: '4plus', label: 'Very High (4%+)', min: 4 },
  { id: '6plus', label: 'Super Engaging (6%+)', min: 6 },
  { id: '8plus', label: 'Exceptional (8%+)', min: 8 },
];

const SORT_OPTIONS = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'followers_desc', label: 'Followers: High to Low' },
  { id: 'followers_asc', label: 'Followers: Low to High' },
  { id: 'engagement_desc', label: 'Engagement: High to Low' },
  { id: 'rating_desc', label: 'Highest Rated' },
  { id: 'collabs_desc', label: 'Most Collaborations' },
];

export function SearchInfluencers({ theme, toggleTheme }: SearchInfluencersProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNiche, setSelectedNiche] = useState('All');
  const [selectedPlatform, setSelectedPlatform] = useState('All');
  const [selectedFollowerRange, setSelectedFollowerRange] = useState('All');
  const [selectedEngagement, setSelectedEngagement] = useState('All');
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);

  const [influencers, setInfluencers] = useState<InfluencerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Bookmarking / Shortlist
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('collabiko_saved_influencers');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const toggleBookmark = (id: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem('collabiko_saved_influencers', JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  // Direct Contact Modal
  const [contactInfluencer, setContactInfluencer] = useState<InfluencerItem | null>(null);

  // Fetch influencers
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listInfluencers({
      search: searchQuery.trim() || undefined,
      niche: selectedNiche === 'All' ? undefined : selectedNiche,
    })
      .then((res) => {
        if (!cancelled) {
          setInfluencers((res.items || []).map(mapApiToInfluencer));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 401) return;
          setError(err?.message || 'Failed to load influencers');
          setInfluencers([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [searchQuery, selectedNiche]);

  // Client-side Filtering & Sorting
  const filteredInfluencers = useMemo(() => {
    let result = [...influencers];

    // Client search filter (cross-checks username, bio, niches, location, platforms)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (inf) =>
          inf.name.toLowerCase().includes(q) ||
          inf.username.toLowerCase().includes(q) ||
          inf.location.toLowerCase().includes(q) ||
          (inf.bio && inf.bio.toLowerCase().includes(q)) ||
          inf.niches.some((n) => n.toLowerCase().includes(q)) ||
          inf.platforms.some((p) => normalizePlatformName(p.platform).toLowerCase().includes(q))
      );
    }

    // Niche filter
    if (selectedNiche !== 'All') {
      result = result.filter((inf) =>
        inf.niches.some((n) => n.toLowerCase() === selectedNiche.toLowerCase())
      );
    }

    // Platform filter
    if (selectedPlatform !== 'All') {
      const targetId = normalizePlatformId(selectedPlatform);
      result = result.filter((inf) =>
        inf.platforms.some((p) => normalizePlatformId(p.platform) === targetId)
      );
    }

    // Follower Range filter
    if (selectedFollowerRange !== 'All') {
      const range = FOLLOWER_RANGES.find((r) => r.id === selectedFollowerRange);
      if (range) {
        result = result.filter(
          (inf) => inf.rawFollowers >= range.min && inf.rawFollowers < range.max
        );
      }
    }

    // Engagement Range filter
    if (selectedEngagement !== 'All') {
      const range = ENGAGEMENT_RANGES.find((r) => r.id === selectedEngagement);
      if (range) {
        result = result.filter((inf) => inf.rawEngagement >= range.min);
      }
    }

    // Verified only
    if (onlyVerified) {
      result = result.filter((inf) => inf.verified);
    }

    // Bookmarked only
    if (onlyBookmarked) {
      result = result.filter((inf) => savedIds.includes(inf.id));
    }

    // Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case 'followers_desc':
          return b.rawFollowers - a.rawFollowers;
        case 'followers_asc':
          return a.rawFollowers - b.rawFollowers;
        case 'engagement_desc':
          return b.rawEngagement - a.rawEngagement;
        case 'rating_desc':
          return b.rating - a.rating;
        case 'collabs_desc':
          return b.collaborationsCount - a.collaborationsCount;
        case 'recommended':
        default: {
          // Verified first, then rating and followers
          if (a.verified !== b.verified) return a.verified ? -1 : 1;
          return b.rating - a.rating;
        }
      }
    });

    return result;
  }, [
    influencers,
    searchQuery,
    selectedNiche,
    selectedPlatform,
    selectedFollowerRange,
    selectedEngagement,
    onlyVerified,
    onlyBookmarked,
    savedIds,
    sortBy,
  ]);

  // Active filter count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedNiche !== 'All') count++;
    if (selectedPlatform !== 'All') count++;
    if (selectedFollowerRange !== 'All') count++;
    if (selectedEngagement !== 'All') count++;
    if (onlyVerified) count++;
    if (onlyBookmarked) count++;
    return count;
  }, [
    selectedNiche,
    selectedPlatform,
    selectedFollowerRange,
    selectedEngagement,
    onlyVerified,
    onlyBookmarked,
  ]);

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedNiche('All');
    setSelectedPlatform('All');
    setSelectedFollowerRange('All');
    setSelectedEngagement('All');
    setOnlyVerified(false);
    setOnlyBookmarked(false);
    setSortBy('recommended');
  };

  const navigateToProfile = (id: string, e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    window.history.pushState({}, '', `/influencer-profile/${id}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo(0, 0);
  };

  return (
    <div className="min-h-screen bg-[rgb(var(--color-background-primary))]">
      <DashboardHeader
        userType="brand"
        theme={theme}
        toggleTheme={toggleTheme}
        showBackButton={true}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-8">
        {/* Page Header */}
        <BrandPageHeader
          title="Search Influencers"
          subtitle={
            loading
              ? 'Finding top verified creators...'
              : `Browse ${filteredInfluencers.length} verified creator${
                  filteredInfluencers.length === 1 ? '' : 's'
                } across 8 social platforms`
          }
          activeTab="search"
        />

        {/* Search, Filter Bar & Controls */}
        <div className="mb-8 space-y-4">
          <div className="bg-[rgb(var(--color-background-secondary))] rounded-2xl p-4 sm:p-5 border border-[rgb(var(--color-border-light))] shadow-xs space-y-4">
            {/* Top row: Search input + Filter button + Bookmarks toggle + View toggle */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
              {/* Search Field */}
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[rgb(var(--color-text-tertiary))]" />
                <input
                  type="text"
                  placeholder="Search creators by name, @handle, niche, location, or bio..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-11 pr-10 py-3 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-[rgb(var(--color-text-tertiary))] text-sm transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-primary))] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                {/* Advanced Filters Toggle */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowFilters(!showFilters)}
                  className={`px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                    showFilters || activeFiltersCount > 0
                      ? 'gradient-primary text-white shadow-primary-glow'
                      : 'bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))]'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>Filters</span>
                  {activeFiltersCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-white text-blue-600 text-xs flex items-center justify-center font-bold">
                      {activeFiltersCount}
                    </span>
                  )}
                </motion.button>

                {/* Shortlist / Bookmarks toggle */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setOnlyBookmarked(!onlyBookmarked)}
                  className={`px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                    onlyBookmarked
                      ? 'bg-rose-500 text-white shadow-xs'
                      : 'bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))]'
                  }`}
                  title="Show shortlisted creators"
                >
                  <Heart
                    className={`w-4 h-4 ${onlyBookmarked ? 'fill-current' : 'text-rose-500'}`}
                  />
                  <span className="hidden sm:inline">Saved</span>
                  {savedIds.length > 0 && (
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded-full ${
                        onlyBookmarked
                          ? 'bg-white text-rose-600 font-bold'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 font-medium'
                      }`}
                    >
                      {savedIds.length}
                    </span>
                  )}
                </motion.button>

                {/* Sort By Dropdown */}
                <div className="relative flex-1 sm:flex-initial">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full sm:w-auto appearance-none pl-3.5 pr-8 py-3 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option
                        key={opt.id}
                        value={opt.id}
                        className="bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))]"
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--color-text-tertiary))] pointer-events-none" />
                </div>

                {/* View Mode Toggle: Grid vs List */}
                <div className="flex items-center bg-[rgb(var(--color-background-primary))] p-1 rounded-xl border border-[rgb(var(--color-border-light))]">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded-lg transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-[rgb(var(--color-background-secondary))] text-blue-600 shadow-2xs'
                        : 'text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-primary))]'
                    }`}
                    title="Grid view"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-lg transition-colors ${
                      viewMode === 'list'
                        ? 'bg-[rgb(var(--color-background-secondary))] text-blue-600 shadow-2xs'
                        : 'text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-primary))]'
                    }`}
                    title="List view"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Platform Filter Pills */}
            <div className="pt-2 border-t border-[rgb(var(--color-border-light))]">
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
                <span className="text-[rgb(var(--color-text-tertiary))] font-medium whitespace-nowrap pl-1 pr-2">
                  Platforms:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedPlatform('All')}
                  className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all ${
                    selectedPlatform === 'All'
                      ? 'gradient-primary text-white shadow-primary-glow'
                      : 'bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))]'
                  }`}
                >
                  All Platforms
                </button>
                {SOCIAL_PLATFORMS.map((platform) => {
                  const isActive =
                    selectedPlatform.toLowerCase() === platform.name.toLowerCase() ||
                    selectedPlatform.toLowerCase() === platform.id.toLowerCase();
                  return (
                    <button
                      key={platform.id}
                      type="button"
                      onClick={() => setSelectedPlatform(platform.name)}
                      className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap flex items-center gap-1.5 transition-all ${
                        isActive
                          ? 'gradient-primary text-white shadow-primary-glow'
                          : 'bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))]'
                      }`}
                    >
                      <PlatformIcon
                        name={platform.id}
                        className={`w-3.5 h-3.5 ${isActive ? 'text-white' : ''}`}
                      />
                      <span>{platform.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Niche Filter Pills */}
            <div className="pt-2 border-t border-[rgb(var(--color-border-light))]">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                <span className="text-[rgb(var(--color-text-tertiary))] font-medium whitespace-nowrap pl-1 pr-2">
                  Niche:
                </span>
                {NICHES.map((niche) => {
                  const isActive = selectedNiche === niche;
                  return (
                    <button
                      key={niche}
                      type="button"
                      onClick={() => setSelectedNiche(niche)}
                      className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all ${
                        isActive
                          ? 'gradient-primary text-white shadow-primary-glow'
                          : 'bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))]'
                      }`}
                    >
                      {niche}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Expandable Advanced Filters Drawer */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden pt-3 border-t border-[rgb(var(--color-border-light))]"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))]">
                    {/* Audience Size Range */}
                    <div>
                      <label className="block text-xs font-semibold text-[rgb(var(--color-text-secondary))] mb-1.5">
                        Audience Size
                      </label>
                      <div className="relative">
                        <select
                          value={selectedFollowerRange}
                          onChange={(e) => setSelectedFollowerRange(e.target.value)}
                          className="w-full appearance-none pl-3 pr-8 py-2 bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                        >
                          {FOLLOWER_RANGES.map((r) => (
                            <option
                              key={r.id}
                              value={r.id}
                              className="bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))]"
                            >
                              {r.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[rgb(var(--color-text-tertiary))] pointer-events-none" />
                      </div>
                    </div>

                    {/* Engagement Rate */}
                    <div>
                      <label className="block text-xs font-semibold text-[rgb(var(--color-text-secondary))] mb-1.5">
                        Engagement Rate
                      </label>
                      <div className="relative">
                        <select
                          value={selectedEngagement}
                          onChange={(e) => setSelectedEngagement(e.target.value)}
                          className="w-full appearance-none pl-3 pr-8 py-2 bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                        >
                          {ENGAGEMENT_RANGES.map((r) => (
                            <option
                              key={r.id}
                              value={r.id}
                              className="bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))]"
                            >
                              {r.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[rgb(var(--color-text-tertiary))] pointer-events-none" />
                      </div>
                    </div>

                    {/* Verified Only Toggle */}
                    <div>
                      <label className="block text-xs font-semibold text-[rgb(var(--color-text-secondary))] mb-1.5">
                        Creator Badges
                      </label>
                      <button
                        type="button"
                        onClick={() => setOnlyVerified(!onlyVerified)}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-between border transition-all ${
                          onlyVerified
                            ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30'
                            : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] border-[rgb(var(--color-border-light))]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5 text-blue-500" />
                          Verified Creators Only
                        </span>
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center text-2xs ${
                            onlyVerified ? 'bg-blue-600 text-white' : 'border border-[rgb(var(--color-border-medium))]'
                          }`}
                        >
                          {onlyVerified && '✓'}
                        </span>
                      </button>
                    </div>

                    {/* Reset Button */}
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={resetAllFilters}
                        className="w-full py-2 px-3 rounded-lg text-xs font-semibold text-[rgb(var(--color-text-secondary))] hover:text-red-500 hover:bg-red-500/10 border border-dashed border-[rgb(var(--color-border-light))] flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset All Filters
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Active Filter Badges Bar */}
          {activeFiltersCount > 0 && (
            <div className="flex items-center gap-2 flex-wrap text-xs pt-1">
              <span className="text-[rgb(var(--color-text-tertiary))] font-medium">Active:</span>
              {selectedNiche !== 'All' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium border border-blue-500/20">
                  Niche: {selectedNiche}
                  <button onClick={() => setSelectedNiche('All')}>
                    <X className="w-3 h-3 hover:text-blue-800" />
                  </button>
                </span>
              )}
              {selectedPlatform !== 'All' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium border border-blue-500/20">
                  Platform: {selectedPlatform}
                  <button onClick={() => setSelectedPlatform('All')}>
                    <X className="w-3 h-3 hover:text-blue-800" />
                  </button>
                </span>
              )}
              {selectedFollowerRange !== 'All' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium border border-blue-500/20">
                  Size: {FOLLOWER_RANGES.find((r) => r.id === selectedFollowerRange)?.label}
                  <button onClick={() => setSelectedFollowerRange('All')}>
                    <X className="w-3 h-3 hover:text-blue-800" />
                  </button>
                </span>
              )}
              {selectedEngagement !== 'All' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium border border-blue-500/20">
                  Engage: {ENGAGEMENT_RANGES.find((r) => r.id === selectedEngagement)?.label}
                  <button onClick={() => setSelectedEngagement('All')}>
                    <X className="w-3 h-3 hover:text-blue-800" />
                  </button>
                </span>
              )}
              {onlyVerified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium border border-blue-500/20">
                  Verified Only
                  <button onClick={() => setOnlyVerified(false)}>
                    <X className="w-3 h-3 hover:text-blue-800" />
                  </button>
                </span>
              )}
              {onlyBookmarked && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 font-medium border border-rose-500/20">
                  Shortlisted Only
                  <button onClick={() => setOnlyBookmarked(false)}>
                    <X className="w-3 h-3 hover:text-rose-800" />
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs text-[rgb(var(--color-text-secondary))] hover:text-red-500 underline ml-1"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-sm flex items-center justify-between">
            <span>{error}</span>
            <button
              onClick={() => setError(null)}
              className="text-red-600 dark:text-red-400 hover:opacity-80"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                : 'space-y-4'
            }
          >
            {[1, 2, 3, 4, 5, 6].map((i) =>
              viewMode === 'grid' ? (
                <div
                  key={i}
                  className="bg-[rgb(var(--color-background-secondary))] rounded-2xl border border-[rgb(var(--color-border-light))] overflow-hidden animate-pulse shadow-xs"
                >
                  <div className="h-28 bg-[rgb(var(--color-background-tertiary))]" />
                  <div className="p-5 pt-0 relative space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-[rgb(var(--color-background-tertiary))] -mt-8 border-4 border-[rgb(var(--color-background-secondary))]" />
                    <div className="space-y-2">
                      <div className="w-32 h-4 bg-[rgb(var(--color-background-tertiary))] rounded" />
                      <div className="w-20 h-3 bg-[rgb(var(--color-background-tertiary))] rounded" />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="h-12 bg-[rgb(var(--color-background-tertiary))] rounded-xl" />
                      <div className="h-12 bg-[rgb(var(--color-background-tertiary))] rounded-xl" />
                      <div className="h-12 bg-[rgb(var(--color-background-tertiary))] rounded-xl" />
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  key={i}
                  className="p-4 bg-[rgb(var(--color-background-secondary))] rounded-2xl border border-[rgb(var(--color-border-light))] animate-pulse flex items-center gap-4"
                >
                  <div className="w-14 h-14 rounded-2xl bg-[rgb(var(--color-background-tertiary))] flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="w-40 h-4 bg-[rgb(var(--color-background-tertiary))] rounded" />
                    <div className="w-24 h-3 bg-[rgb(var(--color-background-tertiary))] rounded" />
                  </div>
                  <div className="w-24 h-8 bg-[rgb(var(--color-background-tertiary))] rounded-xl hidden md:block" />
                </div>
              )
            )}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredInfluencers.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-20 px-4 bg-[rgb(var(--color-background-secondary))] rounded-3xl border border-[rgb(var(--color-border-light))] shadow-xs"
          >
            <div className="w-20 h-20 rounded-3xl bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-tertiary))] flex items-center justify-center mx-auto mb-4 shadow-inner">
              <Search className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-bold text-[rgb(var(--color-text-primary))] mb-2">
              No influencers match your search
            </h3>
            <p className="text-sm text-[rgb(var(--color-text-secondary))] max-w-md mx-auto mb-6">
              We couldn't find any creators matching your current query or filters. Try adjusting
              your search keywords, clearing a few filters, or exploring all platforms.
            </p>
            <button
              onClick={resetAllFilters}
              className="px-6 py-3 rounded-xl gradient-primary text-white font-semibold shadow-primary-glow hover:shadow-primary-glow-hover transition-all text-sm inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reset All Filters
            </button>
          </motion.div>
        )}

        {/* Influencer Grid View */}
        {!loading && filteredInfluencers.length > 0 && viewMode === 'grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredInfluencers.map((influencer, index) => {
              const isSaved = savedIds.includes(influencer.id);
              const accentGradient = getBannerGradient(influencer.primaryNiche);

              return (
                <motion.div
                  key={influencer.id}
                  layout
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.4) }}
                  onClick={() => navigateToProfile(influencer.id)}
                  className="group relative rounded-3xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] hover:border-[rgb(var(--color-primary))]/40 hover:shadow-2xl hover:shadow-[rgb(var(--color-primary))]/10 transition-all flex flex-col justify-between overflow-hidden cursor-pointer"
                >
                  {/* Dynamic Colored Accent Line at the very top */}
                  <div className={`h-1.5 w-full bg-gradient-to-r ${accentGradient}`} />

                  {/* Card Header & Creator Identity */}
                  <div className="p-6 pb-4 space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      {/* Creator Info */}
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-[rgb(var(--color-border-light))] flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                          <InfluencerAvatar
                            src={influencer.avatar}
                            alt={influencer.name}
                            name={influencer.name}
                            username={influencer.username}
                            bio={influencer.bio}
                            niches={influencer.niches}
                            verified={false}
                            size="sm"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-bold text-sm text-[rgb(var(--color-text-primary))] truncate">
                              {influencer.name}
                            </h4>
                            {influencer.verified && (
                              <span
                                className="w-3.5 h-3.5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[9px] shrink-0 font-bold"
                                title="Verified Creator"
                              >
                                ✓
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[rgb(var(--color-text-secondary))] truncate">
                            {influencer.username ? `${influencer.username} • ` : ''}
                            {influencer.primaryNiche}
                          </p>
                        </div>
                      </div>

                      {/* Right Action: Rating Badge & Heart Save */}
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold border bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{influencer.rating}</span>
                          {influencer.reviewsCount > 0 && (
                            <span className="text-[rgb(var(--color-text-tertiary))] font-normal">
                              ({influencer.reviewsCount})
                            </span>
                          )}
                        </span>

                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          type="button"
                          onClick={(e) => toggleBookmark(influencer.id, e)}
                          className="p-2 rounded-xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] hover:border-red-400 transition-colors"
                          title={isSaved ? 'Remove from saved' : 'Save to shortlist'}
                        >
                          <Heart
                            className={`w-4 h-4 transition-colors ${
                              isSaved ? 'fill-red-500 text-red-500' : 'text-[rgb(var(--color-text-tertiary))]'
                            }`}
                          />
                        </motion.button>
                      </div>
                    </div>

                    {/* Category & Characteristics Chips */}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{influencer.primaryNiche}</span>
                      </span>

                      {influencer.collaborationsCount > 0 && (
                        <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] border border-[rgb(var(--color-border-light))] flex items-center gap-1.5">
                          <Target className="w-3.5 h-3.5 text-purple-500" />
                          <span>
                            {influencer.collaborationsCount}{' '}
                            {influencer.collaborationsCount === 1 ? 'collab' : 'collabs'}
                          </span>
                        </span>
                      )}

                      {influencer.engagement && influencer.engagement !== '-' && (
                        <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 ml-auto flex items-center gap-1">
                          <TrendingUp className="w-3.5 h-3.5" />
                          <span>{influencer.engagement}</span>
                        </span>
                      )}
                    </div>

                    {/* Influencer Headline & Bio Snippet */}
                    <div className="space-y-1">
                      <h3
                        onClick={(e) => navigateToProfile(influencer.id, e)}
                        className="font-bold text-base text-[rgb(var(--color-text-primary))] group-hover:text-[rgb(var(--color-primary))] transition-colors line-clamp-1"
                      >
                        {influencer.name}
                      </h3>
                      <p className="text-xs text-[rgb(var(--color-text-secondary))] line-clamp-2 leading-relaxed">
                        {influencer.bio || 'Creator specializing in engaging brand collaborations and creative content.'}
                      </p>
                    </div>
                  </div>

                  {/* Middle Block: Dynamic Rate Hero Box & Specialties & Platforms & Meta Grid */}
                  <div className="px-6 py-2 space-y-3">
                    {/* Dynamic Rate Hero Box */}
                    <div className="p-3.5 rounded-2xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] flex items-center justify-between gap-3 shadow-xs">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))]">
                          Estimated Rate
                        </div>
                        <div className="text-base font-extrabold text-[rgb(var(--color-text-primary))] truncate">
                          {influencer.priceRange}
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] border border-[rgb(var(--color-border-light))]">
                        {influencer.followers} Followers
                      </span>
                    </div>

                    {/* Specialties / Niches */}
                    {influencer.niches && influencer.niches.length > 0 && (
                      <div>
                        <div className="text-[10px] font-bold text-[rgb(var(--color-text-tertiary))] uppercase tracking-wider mb-1.5">
                          Specialties:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {influencer.niches.slice(0, 3).map((niche, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-1 rounded-lg bg-[rgb(var(--color-background-primary))] text-xs font-semibold text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))] flex items-center gap-1.5"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-[rgb(var(--color-primary))]" />
                              <span>#{niche}</span>
                            </span>
                          ))}
                          {influencer.niches.length > 3 && (
                            <span className="px-2 py-1 text-xs text-[rgb(var(--color-text-tertiary))] font-medium">
                              +{influencer.niches.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Platforms Badges */}
                    {influencer.platforms && influencer.platforms.length > 0 && (
                      <div className="flex items-center gap-1.5 pt-1">
                        <span className="text-[10px] font-bold text-[rgb(var(--color-text-tertiary))] uppercase tracking-wider mr-1">
                          Platforms:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {influencer.platforms.map((p, idx) => (
                            <div
                              key={idx}
                              className="px-2 py-1 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] rounded-lg flex items-center gap-1.5 text-xs text-[rgb(var(--color-text-primary))] font-medium"
                            >
                              <PlatformIcon name={p.platform} className="w-3 h-3 text-[rgb(var(--color-text-secondary))]" />
                              <span className="capitalize">{normalizePlatformName(p.platform)}</span>
                              {p.followers && (
                                <span className="text-2xs text-[rgb(var(--color-text-tertiary))]">
                                  ({p.followers})
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Meta Grid (Location, Followers, Engagement) */}
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[rgb(var(--color-border-light))] text-xs text-[rgb(var(--color-text-secondary))]">
                      <div className="flex items-center gap-1.5 truncate" title={`Location: ${influencer.location}`}>
                        <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        <span className="truncate">{influencer.location}</span>
                      </div>

                      <div className="flex items-center gap-1.5 truncate">
                        <Users className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                        <span className="truncate">{influencer.followers}</span>
                      </div>

                      <div className="flex items-center gap-1.5 truncate">
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="truncate">
                          {influencer.engagement && influencer.engagement !== '-' ? influencer.engagement : 'Active'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Role Actions */}
                  <div className="p-4 px-6 bg-[rgb(var(--color-background-tertiary))] border-t border-[rgb(var(--color-border-light))] flex items-center gap-3">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setContactInfluencer(influencer);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] font-bold text-xs text-[rgb(var(--color-text-primary))] hover:border-[rgb(var(--color-primary))] transition-all flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-blue-500" />
                      <span>Message</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={(e) => navigateToProfile(influencer.id, e)}
                      className="flex-1 py-2.5 rounded-xl gradient-primary text-white font-bold text-xs hover:shadow-primary-glow transition-all flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Profile</span>
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Influencer List / Table View */}
        {!loading && filteredInfluencers.length > 0 && viewMode === 'list' && (
          <div className="space-y-3">
            {filteredInfluencers.map((influencer, index) => {
              const isSaved = savedIds.includes(influencer.id);

              return (
                <motion.div
                  key={influencer.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.03, 0.3) }}
                  onClick={() => navigateToProfile(influencer.id)}
                  className="p-4 sm:p-5 bg-[rgb(var(--color-background-secondary))] rounded-2xl border border-[rgb(var(--color-border-light))] hover:border-blue-500/40 shadow-xs hover:shadow-md transition-all flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 cursor-pointer group"
                >
                  {/* Left: Avatar + Identity */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <InfluencerAvatar
                      src={influencer.avatar}
                      alt={influencer.name}
                      name={influencer.name}
                      username={influencer.username}
                      bio={influencer.bio}
                      niches={influencer.niches}
                      verified={influencer.verified}
                      size="md"
                      className="ring-2 ring-[rgb(var(--color-border-light))]"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-sm sm:text-base text-[rgb(var(--color-text-primary))] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                          {influencer.name}
                        </h4>
                        {influencer.username && (
                          <span className="text-xs text-[rgb(var(--color-text-tertiary))] font-medium truncate">
                            {influencer.username}
                          </span>
                        )}
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-2xs font-semibold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span>{influencer.rating}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-[rgb(var(--color-text-secondary))] mt-1 flex-wrap">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[rgb(var(--color-text-tertiary))]" />
                          {influencer.location}
                        </span>
                        <div className="flex items-center gap-1">
                          {influencer.niches.slice(0, 2).map((niche, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded bg-[rgb(var(--color-background-primary))] text-2xs text-[rgb(var(--color-text-secondary))]"
                            >
                              #{niche}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Middle: Platforms & Key Metrics */}
                  <div className="flex items-center gap-6 sm:gap-8 flex-wrap lg:flex-nowrap">
                    {/* Connected Platforms */}
                    <div className="flex items-center gap-1.5">
                      {influencer.platforms.slice(0, 4).map((p, idx) => (
                        <div
                          key={idx}
                          title={normalizePlatformName(p.platform)}
                          className="w-7 h-7 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] flex items-center justify-center text-[rgb(var(--color-text-secondary))]"
                        >
                          <PlatformIcon name={p.platform} className="w-3.5 h-3.5" />
                        </div>
                      ))}
                    </div>

                    {/* Followers */}
                    <div className="text-left sm:text-right min-w-[70px]">
                      <span className="text-2xs text-[rgb(var(--color-text-tertiary))] block">
                        Followers
                      </span>
                      <span className="text-sm font-bold text-[rgb(var(--color-text-primary))]">
                        {influencer.followers}
                      </span>
                    </div>

                    {/* Engagement */}
                    <div className="text-left sm:text-right min-w-[70px]">
                      <span className="text-2xs text-[rgb(var(--color-text-tertiary))] block">
                        Engagement
                      </span>
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        {influencer.engagement}
                      </span>
                    </div>

                    {/* Rate */}
                    <div className="text-left sm:text-right min-w-[80px]">
                      <span className="text-2xs text-[rgb(var(--color-text-tertiary))] block">
                        Est. Rate
                      </span>
                      <span className="text-xs font-semibold text-[rgb(var(--color-text-primary))]">
                        {influencer.priceRange}
                      </span>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
                    <button
                      type="button"
                      onClick={(e) => toggleBookmark(influencer.id, e)}
                      className={`p-2.5 rounded-xl border transition-colors ${
                        isSaved
                          ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                          : 'bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-tertiary))] hover:text-rose-500 border-[rgb(var(--color-border-light))]'
                      }`}
                      title={isSaved ? 'Remove from shortlist' : 'Add to shortlist'}
                    >
                      <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setContactInfluencer(influencer);
                      }}
                      className="p-2.5 rounded-xl bg-[rgb(var(--color-background-primary))] hover:bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))] transition-colors"
                      title="Direct message"
                    >
                      <MessageSquare className="w-4 h-4 text-blue-500" />
                    </button>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={(e) => navigateToProfile(influencer.id, e)}
                      className="px-4 py-2.5 rounded-xl gradient-primary text-white text-xs font-bold hover:shadow-primary-glow-hover transition-all flex items-center gap-1.5 shadow-sm"
                    >
                      <span>View Profile</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>

      {/* Quick Contact Modal */}
      <AnimatePresence>
        {contactInfluencer && (
          <ContactModal
            influencer={contactInfluencer}
            onClose={() => setContactInfluencer(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Quick Contact Modal
// ---------------------------------------------------------------------------

function ContactModal({
  influencer,
  onClose,
}: {
  influencer: InfluencerItem;
  onClose: () => void;
}) {
  const [subject, setSubject] = useState(`Collaboration Opportunity for ${influencer.name}`);
  const [body, setBody] = useState('');
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [campaigns, setCampaigns] = useState<ApiCampaign[]>([]);
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    getMyBrandCampaigns()
      .then((data) => setCampaigns(data.items ?? []))
      .catch(() => setCampaigns([]));
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;

    setSending(true);
    setErrorMessage(null);
    try {
      await sendMessage({
        recipientId: influencer.userId,
        subject: subject.trim() || undefined,
        body: body.trim(),
        campaignId: selectedCampaignId || undefined,
      });
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      setErrorMessage(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 15 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 15 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[rgb(var(--color-background-secondary))] rounded-3xl border border-[rgb(var(--color-border-light))] w-full max-w-lg shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="p-6 border-b border-[rgb(var(--color-border-light))] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <InfluencerAvatar
              src={influencer.avatar}
              alt={influencer.name}
              name={influencer.name}
              username={influencer.username}
              bio={influencer.bio}
              niches={influencer.niches}
              size="sm"
              className="ring-2 ring-[rgb(var(--color-border-light))]"
            />
            <div>
              <h3 className="font-bold text-base text-[rgb(var(--color-text-primary))]">
                Message {influencer.name}
              </h3>
              <p className="text-xs text-[rgb(var(--color-text-secondary))]">
                {influencer.username} • {influencer.followers} followers
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-primary))] hover:bg-[rgb(var(--color-background-primary))]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {success ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-bold text-[rgb(var(--color-text-primary))]">
              Message Sent!
            </h4>
            <p className="text-xs text-[rgb(var(--color-text-secondary))]">
              Your inquiry has been sent to {influencer.name}. You'll be notified when they reply.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSend} className="p-6 space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs">
                {errorMessage}
              </div>
            )}

            {/* Campaign Selection */}
            {campaigns.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-[rgb(var(--color-text-secondary))] mb-1.5">
                  Reference a Campaign (Optional)
                </label>
                <div className="relative">
                  <select
                    value={selectedCampaignId}
                    onChange={(e) => setSelectedCampaignId(e.target.value)}
                    className="w-full appearance-none px-3.5 py-2.5 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option
                      value=""
                      className="bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))]"
                    >
                      General Inquiry / No Campaign
                    </option>
                    {campaigns.map((c) => (
                      <option
                        key={c.id}
                        value={c.id}
                        className="bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))]"
                      >
                        {c.title} ({c.budget || 'Open budget'})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--color-text-tertiary))] pointer-events-none" />
                </div>
              </div>
            )}

            {/* Subject */}
            <div>
              <label className="block text-xs font-semibold text-[rgb(var(--color-text-secondary))] mb-1.5">
                Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Collaboration Inquiry"
              />
            </div>

            {/* Message Body */}
            <div>
              <label className="block text-xs font-semibold text-[rgb(var(--color-text-secondary))] mb-1.5">
                Message *
              </label>
              <textarea
                rows={4}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Introduce your brand and outline what you'd like to collaborate on..."
                className="w-full px-3.5 py-2.5 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending || !body.trim()}
                className="px-5 py-2.5 rounded-xl gradient-primary hover:shadow-primary-glow-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? 'Sending...' : 'Send Message'}</span>
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
