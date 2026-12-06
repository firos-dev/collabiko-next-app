import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  User, Search,
  TrendingUp, Briefcase, Heart,
  Edit, Save, X, Camera, BarChart3,
  ClipboardList, Clock, CheckCircle2, XCircle, AlertCircle,
  ExternalLink, Sparkles, RefreshCw, Send, Calendar, DollarSign, Layers,
  SlidersHorizontal, RotateCcw, ChevronDown, LayoutGrid, List, CheckCircle,
} from 'lucide-react';
import {
  listCampaigns,
  getSavedCampaignIds,
  toggleSaveCampaign,
  applyToCampaign,
  getMyApplications,
  getCampaign,
  type ApiCampaign,
  type ApiApplication,
} from '../src/api/campaigns';
import { CampaignCard, parseCampaign } from '../components/CampaignCard';
import { CampaignDetailsModal } from '../components/CampaignDetailsModal';
import { DashboardHeader } from '../components/DashboardHeader';
import { InfluencerPageHeader } from '../components/InfluencerPageHeader';
import { type InfluencerTab } from '../components/InfluencerNavSwitcher';
import { getMyInfluencerProfile, updateMyInfluencerProfile } from '../src/api/influencers';
import { ApiError } from '../src/api/http';
import { SOCIAL_PLATFORMS, PlatformIcon, normalizePlatformName, normalizePlatformId } from '../src/constants/platforms';

interface Campaign {
  id: string;
  brandName: string;
  brandLogo: string;
  title: string;
  category: string;
  description: string;
  budget: string;
  duration: string;
  location: string;
  platform: string[];
  requirements: { minFollowers: string; engagement: string; niche: string[] };
  deadline: string;
  status: 'open' | 'closing-soon' | 'featured';
  applicants: number;
  rawCampaign?: ApiCampaign;
}

function mapApiToCampaign(c: ApiCampaign): Campaign {
  return {
    id: c.id,
    brandName: c.brand?.brandName ?? 'Brand',
    brandLogo: c.brand?.logoUrl ?? '',
    title: c.title,
    category: c.category,
    description: c.description,
    budget: c.budget ?? '—',
    duration: c.duration ?? '—',
    location: c.location ?? 'Remote',
    platform: (c.platforms?.map((p) => p.platform) ?? []).filter(Boolean),
    requirements: {
      minFollowers: c.minFollowers ?? '—',
      engagement: c.engagementRequirement ?? '—',
      niche: c.niche ? [c.niche] : [],
    },
    deadline: c.deadline ?? '',
    status: (c.status === 'closing-soon' || c.status === 'featured' ? c.status : 'open') as Campaign['status'],
    applicants: c.applicantsCount ?? 0,
    rawCampaign: c,
  };
}

const PAGE_SIZE = 12;

function parseCampaignBudget(val?: string | null): number {
  if (!val) return 0;
  const str = String(val).toLowerCase();
  const matches = str.match(/[0-9,]+/g);
  if (matches && matches.length > 0) {
    const nums = matches.map((m) => parseFloat(m.replace(/,/g, ''))).filter((n) => !isNaN(n));
    if (nums.length > 0) {
      return Math.max(...nums);
    }
  }
  return 0;
}

const CATEGORIES = [
  { id: 'all', label: 'All Categories' },
  { id: 'Fashion & Lifestyle', label: 'Fashion & Lifestyle' },
  { id: 'Tech & Gaming', label: 'Tech & Gaming' },
  { id: 'Beauty & Makeup', label: 'Beauty & Makeup' },
  { id: 'Fitness & Health', label: 'Fitness & Health' },
  { id: 'Travel & Adventure', label: 'Travel & Adventure' },
  { id: 'Food & Cooking', label: 'Food & Cooking' },
  { id: 'Business & Finance', label: 'Business & Finance' },
  { id: 'Entertainment', label: 'Entertainment' },
];

const BUDGET_RANGES = [
  { id: 'All', label: 'All Budgets' },
  { id: '0-500', label: '$0 - $500' },
  { id: '500-1000', label: '$500 - $1,000' },
  { id: '1000-2500', label: '$1,000 - $2,500' },
  { id: '2500plus', label: '$2,500+' },
  { id: 'barter', label: 'Barter / Product Collab' },
  { id: 'affiliate', label: 'Affiliate / Commission' },
];

const CAMPAIGN_TYPES = [
  { id: 'All', label: 'All Campaign Types' },
  { id: 'Paid Collaboration', label: 'Paid Collaboration' },
  { id: 'Barter Collaboration', label: 'Barter / Product Gift' },
  { id: 'Affiliate Partnership', label: 'Affiliate Partnership' },
  { id: 'Long Term Ambassador', label: 'Brand Ambassador' },
  { id: 'Giveaway Campaign', label: 'Giveaway Campaign' },
];

const SORT_OPTIONS = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'newest', label: 'Newest First' },
  { id: 'budget_desc', label: 'Budget: High to Low' },
  { id: 'budget_asc', label: 'Budget: Low to High' },
  { id: 'deadline_asc', label: 'Ending Soonest' },
  { id: 'applicants_desc', label: 'Most Popular' },
];

function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  if (diffMins < 60) return diffMins <= 1 ? 'Just now' : `${diffMins}m ago`;
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

interface InfluencerDashboardProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export function InfluencerDashboard({ theme, toggleTheme }: InfluencerDashboardProps) {
  const [activeTab, setActiveTab] = useState<InfluencerTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam === 'applied' || tabParam === 'profile') return tabParam;
    }
    return 'campaigns';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [selectedBudgetRange, setSelectedBudgetRange] = useState<string>('All');
  const [selectedCampaignType, setSelectedCampaignType] = useState<string>('All');
  const [onlySaved, setOnlySaved] = useState(false);
  const [hideApplied, setHideApplied] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [savedCampaigns, setSavedCampaigns] = useState<string[]>([]);
  const [appliedCampaignIds, setAppliedCampaignIds] = useState<string[]>([]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [applicationData, setApplicationData] = useState({
    coverLetter: '',
    proposedContent: '',
    deliverables: '',
    timeline: '',
    socialLinks: ''
  });
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignsLoading, setCampaignsLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const activeLoadRef = useRef(false);
  const [applySubmitting, setApplySubmitting] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  // Applied campaigns state
  const [appliedApplications, setAppliedApplications] = useState<ApiApplication[]>([]);
  const [appliedLoading, setAppliedLoading] = useState(false);
  const [appliedError, setAppliedError] = useState<string | null>(null);
  const [appliedStatusFilter, setAppliedStatusFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('all');
  const [appliedSearchQuery, setAppliedSearchQuery] = useState('');

  const fetchMyApplications = useCallback(async () => {
    setAppliedLoading(true);
    setAppliedError(null);
    try {
      const data = await getMyApplications({ limit: 100 });
      const items = data.items || [];
      setAppliedApplications(items);
      setAppliedCampaignIds((prev) => {
        const ids = items.map((app) => app.campaign?.id).filter(Boolean) as string[];
        return Array.from(new Set([...prev, ...ids]));
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      setAppliedError(err instanceof Error ? err.message : 'Failed to load applied campaigns');
    } finally {
      setAppliedLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyApplications();
  }, [fetchMyApplications]);

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam === 'applied' || tabParam === 'profile') {
        setActiveTab(tabParam);
      } else {
        setActiveTab('campaigns');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleTabChange = (tab: InfluencerTab) => {
    setActiveTab(tab);
    if (tab === 'applied') {
      fetchMyApplications();
    }
    const newUrl = tab === 'campaigns' ? '/influencer-dashboard' : `/influencer-dashboard?tab=${tab}`;
    window.history.replaceState({}, '', newUrl);
  };

  const handleViewAppliedCampaignDetails = async (campaignId: string) => {
    const existing = campaigns.find((c) => c.id === campaignId);
    if (existing) {
      setSelectedCampaign(existing);
      setShowDetailsModal(true);
      return;
    }
    try {
      const raw = await getCampaign(campaignId);
      if (raw) {
        const mapped: Campaign = {
          id: raw.id,
          brandName: raw.brand?.brandName || 'Brand',
          brandLogo: raw.brand?.logoUrl || '',
          title: raw.title,
          category: raw.category || 'General',
          description: raw.description || '',
          budget: raw.budget || 'Negotiable',
          duration: raw.duration || 'Flexible',
          location: raw.location || 'Anywhere',
          platform: raw.platforms?.map((p) => p.platform) || [],
          requirements: {
            minFollowers: raw.minFollowers || '1K+',
            engagement: raw.engagementRequirement || '2%+',
            niche: raw.niche ? [raw.niche] : [],
          },
          deadline: raw.endDate ? new Date(raw.endDate).toLocaleDateString() : 'Rolling',
          status: 'open',
          applicants: raw.applicantsCount || 0,
          rawCampaign: raw,
        };
        setSelectedCampaign(mapped);
        setShowDetailsModal(true);
      }
    } catch (err) {
      console.error('Failed to load campaign details', err);
    }
  };

  const pendingCount = useMemo(
    () => appliedApplications.filter((a) => a.status === 'pending').length,
    [appliedApplications]
  );
  const acceptedCount = useMemo(
    () => appliedApplications.filter((a) => a.status === 'accepted').length,
    [appliedApplications]
  );
  const rejectedCount = useMemo(
    () => appliedApplications.filter((a) => a.status === 'rejected' || a.status === 'declined').length,
    [appliedApplications]
  );

  const filteredAppliedApplications = useMemo(() => {
    return appliedApplications.filter((app) => {
      const statusLower = (app.status || '').toLowerCase();
      if (appliedStatusFilter === 'rejected') {
        if (statusLower !== 'rejected' && statusLower !== 'declined') return false;
      } else if (appliedStatusFilter !== 'all' && statusLower !== appliedStatusFilter) {
        return false;
      }
      if (appliedSearchQuery.trim()) {
        const q = appliedSearchQuery.toLowerCase().trim();
        const title = app.campaign?.title?.toLowerCase() || '';
        const brand = app.campaign?.brand?.brandName?.toLowerCase() || '';
        const deliverables = app.deliverables?.toLowerCase() || '';
        const coverLetter = app.coverLetter?.toLowerCase() || '';
        const category = app.campaign?.category?.toLowerCase() || '';
        return (
          title.includes(q) ||
          brand.includes(q) ||
          deliverables.includes(q) ||
          coverLetter.includes(q) ||
          category.includes(q)
        );
      }
      return true;
    });
  }, [appliedApplications, appliedStatusFilter, appliedSearchQuery]);

  // Reset and load first page whenever filters change
  useEffect(() => {
    offsetRef.current = 0;
    setCampaigns([]);
    setHasMore(false);
    setCampaignsLoading(true);
    activeLoadRef.current = true;

    listCampaigns({
      search: searchQuery || undefined,
      category: selectedCategory === 'all' ? undefined : selectedCategory,
      platform: selectedPlatform === 'all' ? undefined : selectedPlatform,
      limit: PAGE_SIZE,
      offset: 0,
    })
      .then((res) => {
        const items = (res.items || []).map(mapApiToCampaign);
        setCampaigns(items);
        offsetRef.current = items.length;
        setHasMore(items.length === PAGE_SIZE && items.length < (res.total ?? 0));
      })
      .catch(() => setCampaigns([]))
      .finally(() => {
        setCampaignsLoading(false);
        activeLoadRef.current = false;
      });
  }, [searchQuery, selectedCategory, selectedPlatform]);

  const loadMore = useCallback(() => {
    if (activeLoadRef.current || !hasMore) return;
    activeLoadRef.current = true;
    setLoadingMore(true);
    const currentOffset = offsetRef.current;

    listCampaigns({
      search: searchQuery || undefined,
      category: selectedCategory === 'all' ? undefined : selectedCategory,
      platform: selectedPlatform === 'all' ? undefined : selectedPlatform,
      limit: PAGE_SIZE,
      offset: currentOffset,
    })
      .then((res) => {
        const items = (res.items || []).map(mapApiToCampaign);
        setCampaigns((prev) => [...prev, ...items]);
        offsetRef.current = currentOffset + items.length;
        setHasMore(items.length === PAGE_SIZE && offsetRef.current < (res.total ?? 0));
      })
      .catch(() => {})
      .finally(() => {
        setLoadingMore(false);
        activeLoadRef.current = false;
      });
  }, [hasMore, searchQuery, selectedCategory, selectedPlatform]);

  // Observe sentinel div to trigger loadMore on scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore(); },
      { threshold: 0.1 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  useEffect(() => {
    getSavedCampaignIds().then(setSavedCampaigns).catch(() => setSavedCampaigns([]));
    getMyApplications()
      .then((res) => {
        const ids = (res.items || []).map((app: any) => app.campaign?.id).filter(Boolean) as string[];
        setAppliedCampaignIds(ids);
      })
      .catch(() => setAppliedCampaignIds([]));
  }, []);



  // Profile state — populated from API on mount
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    bio: '',
    location: '',
    website: '',
    logoUrl: '',
    platforms: [] as Array<{ platform: string; followers: string; engagementRate: string }>,
    engagement: '',
    categories: [] as string[],
  });
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savedProfile, setSavedProfile] = useState({
    name: '',
    email: '',
    bio: '',
    location: '',
    website: '',
    logoUrl: '',
    platforms: [] as Array<{ platform: string; followers: string; engagementRate: string }>,
    engagement: '',
    categories: [] as string[],
  });

  useEffect(() => {
    getMyInfluencerProfile()
      .then((data) => {
        if (!data) {
          setProfileError('Profile not found. Please contact support.');
          return;
        }
        setProfile({
          name: [data.user?.firstName, data.user?.lastName].filter(Boolean).join(' ') || '',
          email: data.user?.email || '',
          bio: data.bio || '',
          location: data.location || '',
          website: data.website || '',
          logoUrl: data.user?.avatarUrl || '',
          platforms: (data.platforms || []).map((p) => ({
            platform: p.platform,
            followers: p.followers || '',
            engagementRate: p.engagementRate ? `${p.engagementRate}%` : '',
          })),
          engagement: data.avgEngagement ? `${data.avgEngagement}%` : '',
          categories: (data.niches || []).map((n) => n.niche),
        });
        setSavedProfile({
          name: [data.user?.firstName, data.user?.lastName].filter(Boolean).join(' ') || '',
          email: data.user?.email || '',
          bio: data.bio || '',
          location: data.location || '',
          website: data.website || '',
          logoUrl: data.user?.avatarUrl || '',
          platforms: (data.platforms || []).map((p) => ({
            platform: p.platform,
            followers: p.followers || '',
            engagementRate: p.engagementRate ? `${p.engagementRate}%` : '',
          })),
          engagement: data.avgEngagement ? `${data.avgEngagement}%` : '',
          categories: (data.niches || []).map((n) => n.niche),
        });
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) return;
        setProfileError((err instanceof Error ? err.message : null) || 'Failed to load profile');
      })
      .finally(() => setProfileLoading(false));
  }, []);

  // Client-side Filtering & Sorting for Available Campaigns
  const filteredCampaigns = useMemo(() => {
    let result = [...campaigns];

    // Search filter (cross-checks title, brand, description, category, platforms)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((c) => {
        const title = c.title.toLowerCase();
        const brand = c.brandName.toLowerCase();
        const desc = c.description.toLowerCase();
        const cat = c.category.toLowerCase();
        const plat = c.platform.some((p) => p.toLowerCase().includes(q) || normalizePlatformName(p).toLowerCase().includes(q));
        return title.includes(q) || brand.includes(q) || desc.includes(q) || cat.includes(q) || plat;
      });
    }

    // Category filter
    if (selectedCategory !== 'all') {
      result = result.filter(
        (c) => c.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // Platform filter
    if (selectedPlatform !== 'all') {
      const target = normalizePlatformId(selectedPlatform);
      result = result.filter((c) =>
        c.platform.some(
          (p) =>
            p.toLowerCase() === selectedPlatform.toLowerCase() ||
            normalizePlatformId(p) === target
        )
      );
    }

    // Budget range filter
    if (selectedBudgetRange !== 'All') {
      result = result.filter((c) => {
        const rawBudget = (c.budget || '').toLowerCase();
        const detectedType = parseCampaign(c.rawCampaign || c).campaignType;
        if (selectedBudgetRange === 'barter') {
          return rawBudget.includes('barter') || detectedType === 'Barter Collaboration';
        }
        if (selectedBudgetRange === 'affiliate') {
          return (
            rawBudget.includes('affiliate') ||
            rawBudget.includes('%') ||
            rawBudget.includes('commission') ||
            detectedType === 'Affiliate Partnership'
          );
        }
        const num = parseCampaignBudget(c.budget);
        if (selectedBudgetRange === '0-500') return num > 0 && num <= 500;
        if (selectedBudgetRange === '500-1000') return num > 500 && num <= 1000;
        if (selectedBudgetRange === '1000-2500') return num > 1000 && num <= 2500;
        if (selectedBudgetRange === '2500plus') return num > 2500;
        return true;
      });
    }

    // Campaign Type filter
    if (selectedCampaignType !== 'All') {
      result = result.filter((c) => {
        const detectedType = parseCampaign(c.rawCampaign || c).campaignType;
        return detectedType === selectedCampaignType;
      });
    }

    // Saved only filter
    if (onlySaved) {
      result = result.filter((c) => savedCampaigns.includes(c.id));
    }

    // Hide applied filter
    if (hideApplied) {
      result = result.filter((c) => !appliedCampaignIds.includes(c.id));
    }

    // Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case 'newest': {
          const timeA = a.rawCampaign?.createdAt ? new Date(a.rawCampaign.createdAt).getTime() : 0;
          const timeB = b.rawCampaign?.createdAt ? new Date(b.rawCampaign.createdAt).getTime() : 0;
          return timeB - timeA;
        }
        case 'budget_desc':
          return parseCampaignBudget(b.budget) - parseCampaignBudget(a.budget);
        case 'budget_asc':
          return parseCampaignBudget(a.budget) - parseCampaignBudget(b.budget);
        case 'deadline_asc': {
          const dateA = a.rawCampaign?.endDate ? new Date(a.rawCampaign.endDate).getTime() : Infinity;
          const dateB = b.rawCampaign?.endDate ? new Date(b.rawCampaign.endDate).getTime() : Infinity;
          return dateA - dateB;
        }
        case 'applicants_desc':
          return (b.applicants || 0) - (a.applicants || 0);
        case 'recommended':
        default: {
          const rank = (c: Campaign) => (c.status === 'featured' ? 3 : c.status === 'closing-soon' ? 2 : 1);
          const diff = rank(b) - rank(a);
          if (diff !== 0) return diff;
          return parseCampaignBudget(b.budget) - parseCampaignBudget(a.budget);
        }
      }
    });

    return result;
  }, [
    campaigns,
    searchQuery,
    selectedCategory,
    selectedPlatform,
    selectedBudgetRange,
    selectedCampaignType,
    onlySaved,
    hideApplied,
    savedCampaigns,
    appliedCampaignIds,
    sortBy,
  ]);

  // Active filter count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedCategory !== 'all') count++;
    if (selectedPlatform !== 'all') count++;
    if (selectedBudgetRange !== 'All') count++;
    if (selectedCampaignType !== 'All') count++;
    if (onlySaved) count++;
    if (hideApplied) count++;
    return count;
  }, [
    selectedCategory,
    selectedPlatform,
    selectedBudgetRange,
    selectedCampaignType,
    onlySaved,
    hideApplied,
  ]);

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedPlatform('all');
    setSelectedBudgetRange('All');
    setSelectedCampaignType('All');
    setOnlySaved(false);
    setHideApplied(false);
    setSortBy('recommended');
  };

  const handleToggleSave = async (campaignId: string) => {
    try {
      await toggleSaveCampaign(campaignId);
      const ids = await getSavedCampaignIds();
      setSavedCampaigns(ids);
    } catch {
      // keep UI state
    }
  };

  const handleSubmitApplication = async () => {
    if (!selectedCampaign) return;
    setApplyError(null);
    setApplySubmitting(true);
    try {
      await applyToCampaign(selectedCampaign.id, {
        coverLetter: applicationData.coverLetter.trim() || undefined,
        proposedContent: applicationData.proposedContent.trim() || undefined,
        deliverables: applicationData.deliverables.trim() || undefined,
        timeline: applicationData.timeline.trim() || undefined,
        socialLinks: applicationData.socialLinks.trim() || undefined,
      });
      setAppliedCampaignIds((prev) => (prev.includes(selectedCampaign.id) ? prev : [...prev, selectedCampaign.id]));
      setShowApplicationModal(false);
      setApplicationData({ coverLetter: '', proposedContent: '', deliverables: '', timeline: '', socialLinks: '' });
      fetchMyApplications();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      setApplyError(err instanceof ApiError ? err.message : 'Failed to submit application');
    } finally {
      setApplySubmitting(false);
    }
  };

  const handleSaveProfile = async () => {
    setProfileSaving(true);
    setProfileError(null);
    try {
      const updated = await updateMyInfluencerProfile({
        bio: profile.bio || null,
        location: profile.location || null,
        website: profile.website || null,
        avatarUrl: profile.logoUrl?.trim() || null,
        logoUrl: profile.logoUrl?.trim() || null,
        niches: profile.categories.map((c) => ({ niche: c })),
        platforms: profile.platforms.map((p) => ({
          platform: p.platform,
          followers: p.followers || undefined,
          engagementRate: p.engagementRate || undefined,
        })),
      });
      setProfile({
        name: [updated.user?.firstName, updated.user?.lastName].filter(Boolean).join(' ') || '',
        email: updated.user?.email || '',
        bio: updated.bio || '',
        location: updated.location || '',
        website: updated.website || '',
        logoUrl: updated.user?.avatarUrl || '',
        platforms: (updated.platforms || []).map((p) => ({
          platform: p.platform,
          followers: p.followers || '',
          engagementRate: p.engagementRate ? `${p.engagementRate}%` : '',
        })),
        engagement: updated.avgEngagement ? `${updated.avgEngagement}%` : '',
        categories: (updated.niches || []).map((n) => n.niche),
      });
      setSavedProfile({
        name: [updated.user?.firstName, updated.user?.lastName].filter(Boolean).join(' ') || '',
        email: updated.user?.email || '',
        bio: updated.bio || '',
        location: updated.location || '',
        website: updated.website || '',
        logoUrl: updated.user?.avatarUrl || '',
        platforms: (updated.platforms || []).map((p) => ({
          platform: p.platform,
          followers: p.followers || '',
          engagementRate: p.engagementRate ? `${p.engagementRate}%` : '',
        })),
        engagement: updated.avgEngagement ? `${updated.avgEngagement}%` : '',
        categories: (updated.niches || []).map((n) => n.niche),
      });
      setEditingProfile(false);
      window.dispatchEvent(
        new CustomEvent('collabiko_influencer_profile_updated', {
          detail: {
            name: [updated.user?.firstName, updated.user?.lastName].filter(Boolean).join(' ') || '',
            avatarUrl: updated.user?.avatarUrl || null,
            user: updated.user,
          },
        })
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      setProfileError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[rgb(var(--color-background-primary))]">
      <DashboardHeader
        userType="influencer"
        theme={theme}
        toggleTheme={toggleTheme}
        userName={profile.name || undefined}
        userSubtitle="Influencer"
        showBackButton={false}
        onEditProfile={() => {
          handleTabChange('profile');
          setEditingProfile(true);
        }}
        onViewAppliedCampaigns={() => {
          handleTabChange('applied');
        }}
      />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-8">
        <InfluencerPageHeader
          title={
            activeTab === 'campaigns'
              ? 'Available Campaigns'
              : activeTab === 'applied'
              ? 'Applied Campaigns'
              : 'My Profile'
          }
          subtitle={
            activeTab === 'campaigns'
              ? campaignsLoading
                ? 'Finding available campaigns...'
                : `Browse ${filteredCampaigns.length} sponsorship ${
                    filteredCampaigns.length === 1 ? 'opportunity' : 'opportunities'
                  } across platforms`
              : activeTab === 'applied'
              ? `${appliedApplications.length} sponsorship ${appliedApplications.length === 1 ? 'application' : 'applications'} submitted`
              : 'Manage your creator profile, metrics, and connected platforms'
          }
          activeTab={activeTab}
          appliedCount={appliedApplications.length}
          onTabChange={handleTabChange}
        />
        <AnimatePresence mode="wait">
          {activeTab === 'campaigns' ? (
            <motion.div
              key="campaigns"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {/* Search, Filter Bar & Controls */}
              <div className="mb-8 space-y-4">
                <div className="bg-[rgb(var(--color-background-secondary))] rounded-2xl p-4 sm:p-5 border border-[rgb(var(--color-border-light))] shadow-xs space-y-4">
                  {/* Top row: Search input + Filter button + Saved toggle + Sort dropdown + View toggle */}
                  <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
                    {/* Search Field */}
                    <div className="relative flex-1">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[rgb(var(--color-text-tertiary))]" />
                      <input
                        type="text"
                        placeholder="Search campaigns by title, brand, category, or description..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-11 pr-10 py-3 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-[rgb(var(--color-text-tertiary))] text-sm transition-all"
                      />
                      {searchQuery && (
                        <button
                          type="button"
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

                      {/* Saved / Bookmarks toggle */}
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setOnlySaved(!onlySaved)}
                        className={`px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all ${
                          onlySaved
                            ? 'bg-rose-500 text-white shadow-xs'
                            : 'bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))]'
                        }`}
                        title="Show saved campaigns"
                      >
                        <Heart
                          className={`w-4 h-4 ${onlySaved ? 'fill-current' : 'text-rose-500'}`}
                        />
                        <span className="hidden sm:inline">Saved</span>
                        {savedCampaigns.length > 0 && (
                          <span
                            className={`text-xs px-1.5 py-0.5 rounded-full ${
                              onlySaved
                                ? 'bg-white text-rose-600 font-bold'
                                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 font-medium'
                            }`}
                          >
                            {savedCampaigns.length}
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
                          type="button"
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
                          type="button"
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
                        onClick={() => setSelectedPlatform('all')}
                        className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all ${
                          selectedPlatform === 'all'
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
                            onClick={() => setSelectedPlatform(platform.id)}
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

                  {/* Quick Category Filter Pills */}
                  <div className="pt-2 border-t border-[rgb(var(--color-border-light))]">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                      <span className="text-[rgb(var(--color-text-tertiary))] font-medium whitespace-nowrap pl-1 pr-2">
                        Category:
                      </span>
                      {CATEGORIES.map((cat) => {
                        const isActive = selectedCategory.toLowerCase() === cat.id.toLowerCase();
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSelectedCategory(cat.id)}
                            className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all ${
                              isActive
                                ? 'gradient-primary text-white shadow-primary-glow'
                                : 'bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))]'
                            }`}
                          >
                            {cat.label}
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
                          {/* Budget Range */}
                          <div>
                            <label className="block text-xs font-semibold text-[rgb(var(--color-text-secondary))] mb-1.5">
                              Budget Range
                            </label>
                            <div className="relative">
                              <select
                                value={selectedBudgetRange}
                                onChange={(e) => setSelectedBudgetRange(e.target.value)}
                                className="w-full appearance-none pl-3 pr-8 py-2 bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                              >
                                {BUDGET_RANGES.map((r) => (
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

                          {/* Campaign Type */}
                          <div>
                            <label className="block text-xs font-semibold text-[rgb(var(--color-text-secondary))] mb-1.5">
                              Campaign Type
                            </label>
                            <div className="relative">
                              <select
                                value={selectedCampaignType}
                                onChange={(e) => setSelectedCampaignType(e.target.value)}
                                className="w-full appearance-none pl-3 pr-8 py-2 bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                              >
                                {CAMPAIGN_TYPES.map((t) => (
                                  <option
                                    key={t.id}
                                    value={t.id}
                                    className="bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))]"
                                  >
                                    {t.label}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[rgb(var(--color-text-tertiary))] pointer-events-none" />
                            </div>
                          </div>

                          {/* Hide Applied Toggle */}
                          <div>
                            <label className="block text-xs font-semibold text-[rgb(var(--color-text-secondary))] mb-1.5">
                              Application Status
                            </label>
                            <button
                              type="button"
                              onClick={() => setHideApplied(!hideApplied)}
                              className={`w-full py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-between border transition-all ${
                                hideApplied
                                  ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30'
                                  : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] border-[rgb(var(--color-border-light))]'
                              }`}
                            >
                              <span className="flex items-center gap-1.5">
                                <CheckCircle className="w-3.5 h-3.5 text-blue-500" />
                                Hide Already Applied
                              </span>
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center text-2xs ${
                                  hideApplied ? 'bg-blue-600 text-white' : 'border border-[rgb(var(--color-border-medium))]'
                                }`}
                              >
                                {hideApplied && '✓'}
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
                    {selectedCategory !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium border border-blue-500/20">
                        Category: {CATEGORIES.find((c) => c.id.toLowerCase() === selectedCategory.toLowerCase())?.label || selectedCategory}
                        <button type="button" onClick={() => setSelectedCategory('all')}>
                          <X className="w-3 h-3 hover:text-blue-800" />
                        </button>
                      </span>
                    )}
                    {selectedPlatform !== 'all' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium border border-blue-500/20">
                        Platform: {normalizePlatformName(selectedPlatform)}
                        <button type="button" onClick={() => setSelectedPlatform('all')}>
                          <X className="w-3 h-3 hover:text-blue-800" />
                        </button>
                      </span>
                    )}
                    {selectedBudgetRange !== 'All' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium border border-blue-500/20">
                        Budget: {BUDGET_RANGES.find((r) => r.id === selectedBudgetRange)?.label}
                        <button type="button" onClick={() => setSelectedBudgetRange('All')}>
                          <X className="w-3 h-3 hover:text-blue-800" />
                        </button>
                      </span>
                    )}
                    {selectedCampaignType !== 'All' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium border border-blue-500/20">
                        Type: {CAMPAIGN_TYPES.find((t) => t.id === selectedCampaignType)?.label}
                        <button type="button" onClick={() => setSelectedCampaignType('All')}>
                          <X className="w-3 h-3 hover:text-blue-800" />
                        </button>
                      </span>
                    )}
                    {onlySaved && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 font-medium border border-rose-500/20">
                        Saved Only
                        <button type="button" onClick={() => setOnlySaved(false)}>
                          <X className="w-3 h-3 hover:text-rose-800" />
                        </button>
                      </span>
                    )}
                    {hideApplied && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium border border-blue-500/20">
                        Hide Applied
                        <button type="button" onClick={() => setHideApplied(false)}>
                          <X className="w-3 h-3 hover:text-blue-800" />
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

              {/* Results Count & Saved Filter Link */}
              <div className="mb-6 flex items-center justify-between text-sm">
                <p className="text-[rgb(var(--color-text-secondary))]">
                  Showing <span className="font-semibold text-[rgb(var(--color-text-primary))]">{filteredCampaigns.length}</span> {filteredCampaigns.length === 1 ? 'campaign' : 'campaigns'}
                  {activeFiltersCount > 0 && <span className="text-[rgb(var(--color-text-tertiary))] ml-1.5">(filtered)</span>}
                </p>
                {savedCampaigns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setOnlySaved(!onlySaved)}
                    className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
                      onlySaved
                        ? 'bg-rose-500/10 text-rose-600 border-rose-500/30'
                        : 'text-[rgb(var(--color-text-secondary))] hover:text-rose-500 border-transparent'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${onlySaved ? 'fill-rose-500 text-rose-500' : 'text-rose-500'}`} />
                    <span>{savedCampaigns.length} Saved</span>
                  </button>
                )}
              </div>

              {/* Campaign Cards List / Grid */}
              <div className={viewMode === 'grid' ? 'grid grid-cols-1 lg:grid-cols-2 gap-6' : 'grid grid-cols-1 gap-4'}>
                {filteredCampaigns.map((campaign) => (
                  <CampaignCard
                    key={campaign.id}
                    campaign={campaign.rawCampaign || campaign}
                    role="influencer"
                    isSaved={savedCampaigns.includes(campaign.id)}
                    hasApplied={appliedCampaignIds.includes(campaign.id)}
                    onToggleSave={() => handleToggleSave(campaign.id)}
                    onViewDetails={() => {
                      setSelectedCampaign(campaign);
                      setShowDetailsModal(true);
                    }}
                    onApply={() => {
                      setSelectedCampaign(campaign);
                      setShowApplicationModal(true);
                    }}
                  />
                ))}
              </div>

              {/* Scroll sentinel — triggers loadMore when visible */}
              {hasMore && <div ref={sentinelRef} className="h-8" />}

              {loadingMore && (
                <div className="text-center py-6 text-[rgb(var(--color-text-secondary))] text-sm">
                  Loading more campaigns...
                </div>
              )}

              {campaignsLoading && (
                <div className="text-center py-16 text-[rgb(var(--color-text-secondary))]">Loading campaigns...</div>
              )}
              {!campaignsLoading && filteredCampaigns.length === 0 && (
                <div className="text-center py-16 bg-[rgb(var(--color-background-secondary))] rounded-2xl border border-[rgb(var(--color-border-light))] p-8">
                  <Briefcase className="w-16 h-16 text-[rgb(var(--color-text-tertiary))] mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-[rgb(var(--color-text-primary))]">No campaigns found</h3>
                  <p className="text-[rgb(var(--color-text-secondary))] text-sm mt-1 max-w-md mx-auto">
                    No campaigns matched your current search keywords or active filter criteria.
                  </p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-[rgb(var(--color-background-primary))] hover:bg-[rgb(var(--color-background-tertiary))] border border-[rgb(var(--color-border-light))] rounded-xl text-xs font-semibold text-[rgb(var(--color-text-primary))] transition-colors shadow-2xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset all filters</span>
                  </button>
                </div>
              )}
            </motion.div>
          ) : activeTab === 'applied' ? (
            <motion.div
              key="applied"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              {/* Error banner */}
              {appliedError && (
                <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-600 dark:text-red-400 text-sm flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{appliedError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={fetchMyApplications}
                    className="underline text-xs font-semibold ml-2 hover:opacity-80 flex-shrink-0"
                  >
                    Try again
                  </button>
                </div>
              )}

              {/* Controls Bar: Search & Status Filters */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                  <div className="flex-1 relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--color-text-tertiary))]" />
                    <input
                      type="text"
                      placeholder="Search applied campaigns by title, brand, or pitch..."
                      value={appliedSearchQuery}
                      onChange={(e) => setAppliedSearchQuery(e.target.value)}
                      className="w-full pl-11 pr-10 py-3 text-sm bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-[rgb(var(--color-text-tertiary))]"
                    />
                    {appliedSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setAppliedSearchQuery('')}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-primary))]"
                        aria-label="Clear search"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={fetchMyApplications}
                      disabled={appliedLoading}
                      title="Refresh applied campaigns"
                      className="px-4 py-3 rounded-xl border border-[rgb(var(--color-border-light))] bg-[rgb(var(--color-background-secondary))] hover:bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] text-xs font-semibold flex items-center gap-2 transition-all disabled:opacity-50 shadow-2xs"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${appliedLoading ? 'animate-spin text-blue-500' : ''}`} />
                      <span>Refresh</span>
                    </button>
                  </div>
                </div>

                {/* Status Tabs */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAppliedStatusFilter('all')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      appliedStatusFilter === 'all'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] hover:bg-[rgb(var(--color-background-tertiary))] border border-[rgb(var(--color-border-light))]'
                    }`}
                  >
                    <span>All Applications</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-2xs ${
                        appliedStatusFilter === 'all'
                          ? 'bg-white/20 text-white'
                          : 'bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-tertiary))]'
                      }`}
                    >
                      {appliedApplications.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAppliedStatusFilter('pending')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      appliedStatusFilter === 'pending'
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] hover:bg-[rgb(var(--color-background-tertiary))] border border-[rgb(var(--color-border-light))]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        appliedStatusFilter === 'pending' ? 'bg-white' : 'bg-amber-500'
                      }`}
                    />
                    <span>Pending Review</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-2xs ${
                        appliedStatusFilter === 'pending'
                          ? 'bg-white/20 text-white'
                          : 'bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-tertiary))]'
                      }`}
                    >
                      {pendingCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAppliedStatusFilter('accepted')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      appliedStatusFilter === 'accepted'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] hover:bg-[rgb(var(--color-background-tertiary))] border border-[rgb(var(--color-border-light))]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        appliedStatusFilter === 'accepted' ? 'bg-white' : 'bg-emerald-500'
                      }`}
                    />
                    <span>Accepted</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-2xs ${
                        appliedStatusFilter === 'accepted'
                          ? 'bg-white/20 text-white'
                          : 'bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-tertiary))]'
                      }`}
                    >
                      {acceptedCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAppliedStatusFilter('rejected')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      appliedStatusFilter === 'rejected'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] hover:bg-[rgb(var(--color-background-tertiary))] border border-[rgb(var(--color-border-light))]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        appliedStatusFilter === 'rejected' ? 'bg-white' : 'bg-rose-500'
                      }`}
                    />
                    <span>Declined</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-2xs ${
                        appliedStatusFilter === 'rejected'
                          ? 'bg-white/20 text-white'
                          : 'bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-tertiary))]'
                      }`}
                    >
                      {rejectedCount}
                    </span>
                  </button>
                </div>
              </div>

              {/* Applied Campaigns List */}
              {appliedLoading && appliedApplications.length === 0 ? (
                <div className="text-center py-20 text-[rgb(var(--color-text-secondary))]">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-3 text-blue-500" />
                  <p className="text-sm font-medium">Loading your applied campaigns...</p>
                </div>
              ) : appliedApplications.length === 0 ? (
                <div className="text-center py-20 bg-[rgb(var(--color-background-secondary))] rounded-2xl border border-[rgb(var(--color-border-light))] p-8">
                  <ClipboardList className="w-16 h-16 text-[rgb(var(--color-text-tertiary))] mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-[rgb(var(--color-text-primary))]">No applications yet</h3>
                  <p className="text-[rgb(var(--color-text-secondary))] text-sm mt-1 max-w-md mx-auto">
                    Explore available campaigns and submit your pitch to brands looking for creators like you.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleTabChange('campaigns')}
                    className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-xs transition-colors"
                  >
                    <Briefcase className="w-4 h-4" />
                    <span>Browse Campaigns</span>
                  </button>
                </div>
              ) : filteredAppliedApplications.length === 0 ? (
                <div className="text-center py-16 bg-[rgb(var(--color-background-secondary))] rounded-2xl border border-[rgb(var(--color-border-light))] p-8">
                  <Search className="w-12 h-12 text-[rgb(var(--color-text-tertiary))] mx-auto mb-3" />
                  <h3 className="text-base font-bold text-[rgb(var(--color-text-primary))]">No applications found</h3>
                  <p className="text-[rgb(var(--color-text-secondary))] text-sm mt-1">
                    No applied campaigns match your active search or filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedSearchQuery('');
                      setAppliedStatusFilter('all');
                    }}
                    className="mt-4 px-4 py-2 bg-[rgb(var(--color-background-primary))] hover:bg-[rgb(var(--color-background-tertiary))] border border-[rgb(var(--color-border-light))] rounded-xl text-xs font-semibold text-[rgb(var(--color-text-primary))] transition-colors"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {filteredAppliedApplications.map((app) => {
                    const brandName = app.campaign?.brand?.brandName || 'Brand';
                    const logoUrl = app.campaign?.brand?.logoUrl;
                    const isPending = app.status === 'pending';
                    const isAccepted = app.status === 'accepted';
                    const isRejected = app.status === 'rejected' || app.status === 'declined';
                    const isExpired = app.status === 'expired';

                    return (
                      <div
                        key={app.id}
                        className="p-5 sm:p-6 bg-[rgb(var(--color-background-secondary))] rounded-2xl border border-[rgb(var(--color-border-light))] hover:border-[rgb(var(--color-border-medium))] shadow-xs hover:shadow-md transition-all space-y-4"
                      >
                        {/* Top Header: Brand Info & Status */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                            {/* Brand Logo / Initial */}
                            <div className="w-12 h-12 rounded-xl flex-shrink-0 overflow-hidden border border-[rgb(var(--color-border-light))] bg-[rgb(var(--color-background-tertiary))] flex items-center justify-center">
                              {logoUrl ? (
                                <img
                                  src={logoUrl}
                                  alt={brandName}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = 'none';
                                  }}
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-xs">
                                  {brandName.charAt(0).toUpperCase()}
                                </div>
                              )}
                            </div>

                            {/* Campaign and Brand Title */}
                            <div className="min-w-0 flex-1">
                              <div className="text-2xs font-bold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))]">
                                {brandName}
                              </div>
                              <h3
                                onClick={() => app.campaign?.id && handleViewAppliedCampaignDetails(app.campaign.id)}
                                className="font-bold text-base sm:text-lg text-[rgb(var(--color-text-primary))] hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer transition-colors truncate mt-0.5"
                                title={app.campaign?.title || 'View campaign details'}
                              >
                                {app.campaign?.title || 'Campaign'}
                              </h3>
                              <div className="flex flex-wrap items-center gap-2 text-xs text-[rgb(var(--color-text-secondary))] mt-1.5">
                                {app.campaign?.category && (
                                  <span className="px-2 py-0.5 rounded-md bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-secondary))] font-medium">
                                    {app.campaign.category}
                                  </span>
                                )}
                                {app.createdAt && (
                                  <span className="flex items-center gap-1 text-[rgb(var(--color-text-tertiary))]">
                                    <Clock className="w-3.5 h-3.5" />
                                    Applied {formatRelativeTime(app.createdAt)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Status Badge */}
                          <div className="flex items-center self-start sm:self-auto flex-shrink-0">
                            {isAccepted && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                Accepted
                              </span>
                            )}
                            {isRejected && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20">
                                <XCircle className="w-3.5 h-3.5 text-rose-500" />
                                Declined
                              </span>
                            )}
                            {isExpired && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-500/10 text-gray-700 dark:text-gray-400 border border-gray-500/20">
                                <AlertCircle className="w-3.5 h-3.5 text-gray-400" />
                                Expired
                              </span>
                            )}
                            {isPending && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                Pending Review
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Campaign Description (if available) */}
                        {app.campaign?.description && (
                          <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))] line-clamp-2 leading-relaxed">
                            {app.campaign.description}
                          </p>
                        )}

                        {/* Proposal specs chips */}
                        {(app.proposedPrice || app.timeline || app.deliverables || app.campaign?.budget) && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {app.proposedPrice ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs font-semibold text-blue-700 dark:text-blue-400">
                                <DollarSign className="w-3.5 h-3.5 text-blue-500" />
                                <span>Proposed Rate: {app.proposedPrice}</span>
                              </span>
                            ) : app.campaign?.budget ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-xs font-medium text-[rgb(var(--color-text-secondary))]">
                                <DollarSign className="w-3.5 h-3.5 text-[rgb(var(--color-text-tertiary))]" />
                                <span>Campaign Budget: {app.campaign.budget}</span>
                              </span>
                            ) : null}

                            {app.timeline && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-xs font-medium text-[rgb(var(--color-text-secondary))]">
                                <Calendar className="w-3.5 h-3.5 text-[rgb(var(--color-text-tertiary))]" />
                                <span>Timeline: {app.timeline}</span>
                              </span>
                            )}

                            {app.deliverables && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-xs font-medium text-[rgb(var(--color-text-secondary))]">
                                <Layers className="w-3.5 h-3.5 text-[rgb(var(--color-text-tertiary))]" />
                                <span>Deliverables: {app.deliverables}</span>
                              </span>
                            )}
                          </div>
                        )}

                        {/* Pitch / Cover Letter block */}
                        {app.coverLetter && (
                          <div className="p-3.5 rounded-xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] space-y-1">
                            <div className="text-2xs font-bold uppercase tracking-wider text-[rgb(var(--color-text-tertiary))] flex items-center gap-1">
                              <Send className="w-3 h-3 text-blue-500" />
                              <span>Your Pitch</span>
                            </div>
                            <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))] leading-relaxed line-clamp-3 whitespace-pre-line">
                              {app.coverLetter}
                            </p>
                          </div>
                        )}

                        {/* Footer Actions */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[rgb(var(--color-border-light))]">
                          {isAccepted ? (
                            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Brand accepted your application! Prepare your deliverables.</span>
                            </div>
                          ) : isPending ? (
                            <div className="flex items-center gap-1.5 text-xs text-[rgb(var(--color-text-tertiary))]">
                              <Clock className="w-3.5 h-3.5" />
                              <span>Under review by {brandName}</span>
                            </div>
                          ) : (
                            <div />
                          )}

                          {app.campaign?.id && (
                            <button
                              type="button"
                              onClick={() => handleViewAppliedCampaignDetails(app.campaign!.id)}
                              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[rgb(var(--color-background-primary))] hover:bg-blue-600 hover:text-white border border-[rgb(var(--color-border-light))] hover:border-transparent text-[rgb(var(--color-text-primary))] transition-all shadow-2xs self-end sm:self-auto"
                            >
                              <span>View Campaign Details</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {/* Profile Management */}
              {profileError && (
                <div className="mb-4 px-4 py-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm">
                  {profileError}
                </div>
              )}
              {profileLoading ? (
                <div className="text-center py-12 text-[rgb(var(--color-text-secondary))]">Loading profile...</div>
              ) : (
                <div className="bg-[rgb(var(--color-background-secondary))] rounded-2xl border border-[rgb(var(--color-border-light))] overflow-hidden">
                  {/* Profile Header */}
                  <div className="relative h-48 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500">
                    <div className="absolute inset-0 bg-black/10"></div>
                  </div>

                  <div className="px-8 pb-8">
                    {/* Profile Image */}
                    <div className="relative -mt-20 mb-6">
                      <div className="w-32 h-32 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full border-4 border-[rgb(var(--color-background-secondary))] flex items-center justify-center shadow-xl overflow-hidden">
                        {profile.logoUrl ? (
                          <img
                            src={profile.logoUrl}
                            alt="Influencer profile"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <User className="w-16 h-16 text-white" />
                        )}
                      </div>
                      {editingProfile && (
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          className="absolute bottom-0 right-0 w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-lg"
                          title="Change logo URL below"
                        >
                          <Camera className="w-5 h-5" />
                        </motion.button>
                      )}
                    </div>

                    {/* Edit Toggle */}
                    <div className="flex justify-end mb-6">
                      {!editingProfile ? (
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setEditingProfile(true)}
                          className="px-6 py-2 bg-blue-600 text-white rounded-xl flex items-center gap-2 hover:bg-blue-700 transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                          Edit Profile
                        </motion.button>
                      ) : (
                        <div className="flex gap-3">
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => { setProfile(savedProfile); setEditingProfile(false); }}
                            className="px-6 py-2 bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-primary))] rounded-xl flex items-center gap-2 hover:bg-[rgb(var(--color-background-primary))] transition-colors"
                          >
                            <X className="w-4 h-4" />
                            Cancel
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleSaveProfile}
                            disabled={profileSaving}
                            className="px-6 py-2 bg-green-600 text-white rounded-xl flex items-center gap-2 hover:bg-green-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            <Save className="w-4 h-4" />
                            {profileSaving ? 'Saving...' : 'Save Changes'}
                          </motion.button>
                        </div>
                      )}
                    </div>

                    {/* Profile Form */}
                    <div className="space-y-6">
                      {/* Basic Info */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">Full Name</label>
                          <input
                            type="text"
                            value={profile.name}
                            readOnly
                            disabled={true}
                            className="w-full px-4 py-2 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">Email</label>
                          <input
                            type="email"
                            value={profile.email}
                            readOnly
                            disabled={true}
                            className="w-full px-4 py-2 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">Phone</label>
                          <input
                            type="tel"
                            value=""
                            disabled={true}
                            placeholder="Not available"
                            className="w-full px-4 py-2 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">Location</label>
                          <input
                            type="text"
                            value={profile.location}
                            onChange={(e) => setProfile((prev) => ({...prev, location: e.target.value}))}
                            disabled={!editingProfile}
                            className="w-full px-4 py-2 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">Website</label>
                          <input
                            type="url"
                            value={profile.website}
                            onChange={(e) => setProfile((prev) => ({...prev, website: e.target.value}))}
                            disabled={!editingProfile}
                            placeholder="https://yourportfolio.com"
                            className="w-full px-4 py-2 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">Logo URL</label>
                          <input
                            type="url"
                            value={profile.logoUrl}
                            onChange={(e) => setProfile((prev) => ({...prev, logoUrl: e.target.value}))}
                            disabled={!editingProfile}
                            placeholder="https://example.com/logo.png"
                            className="w-full px-4 py-2 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">Bio</label>
                        <textarea
                          value={profile.bio}
                          onChange={(e) => setProfile((prev) => ({...prev, bio: e.target.value}))}
                          disabled={!editingProfile}
                          rows={4}
                          className="w-full px-4 py-2 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 resize-none"
                        />
                      </div>

                      {/* Social Media Stats */}
                      <div>
                        <h3 className="font-semibold text-[rgb(var(--color-text-primary))] mb-4">Social Media Analytics</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {profile.platforms.length === 0 && !editingProfile && (
                            <p className="col-span-4 text-[rgb(var(--color-text-secondary))] text-sm">No platforms added yet.</p>
                          )}
                          {profile.platforms.map((p) => (
                            <div key={p.platform} className="p-4 bg-[rgb(var(--color-background-primary))] rounded-xl border border-[rgb(var(--color-border-light))]">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <PlatformIcon name={p.platform} className="w-4 h-4" />
                                  <span className="text-sm font-semibold text-[rgb(var(--color-text-primary))]">{normalizePlatformName(p.platform)}</span>
                                </div>
                                {editingProfile && (
                                  <button
                                    onClick={() => setProfile((prev) => ({ ...prev, platforms: prev.platforms.filter((x) => x.platform !== p.platform) }))}
                                    className="text-[rgb(var(--color-text-tertiary))] hover:text-red-500 transition-colors"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                              {editingProfile ? (
                                <input
                                  type="text"
                                  value={p.followers}
                                  onChange={(e) => setProfile((prev) => ({
                                    ...prev,
                                    platforms: prev.platforms.map((x) =>
                                      x.platform === p.platform ? { ...x, followers: e.target.value } : x
                                    ),
                                  }))}
                                  placeholder="e.g. 125K"
                                  className="w-full text-sm px-2 py-1 bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] rounded text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                              ) : (
                                <p className="text-xl font-bold text-[rgb(var(--color-text-primary))]">{p.followers || '—'}</p>
                              )}
                            </div>
                          ))}
                          {editingProfile && (() => {
                            const added = new Set(profile.platforms.map((p) => normalizePlatformId(p.platform)));
                            const available = SOCIAL_PLATFORMS.filter((p) => !added.has(p.id));
                            if (available.length === 0) return null;
                            return (
                              <div className="p-4 border-2 border-dashed border-[rgb(var(--color-border-light))] rounded-xl flex flex-col items-center justify-center">
                                <select
                                  className="w-full text-sm px-2 py-1 bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] rounded text-[rgb(var(--color-text-primary))] focus:outline-none cursor-pointer"
                                  value=""
                                  onChange={(e) => {
                                    if (!e.target.value) return;
                                    setProfile((prev) => ({ ...prev, platforms: [...prev.platforms, { platform: e.target.value, followers: '', engagementRate: '' }] }));
                                  }}
                                >
                                  <option value="" className="bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))]">
                                    + Add platform
                                  </option>
                                  {available.map((p) => (
                                    <option key={p.id} value={p.id} className="bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))]">
                                      {p.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            );
                          })()}
                        </div>
                      </div>

                      {/* Engagement Rate */}
                      <div className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl border border-green-200 dark:border-green-800">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/40 rounded-xl flex items-center justify-center">
                              <TrendingUp className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                              <p className="text-sm text-[rgb(var(--color-text-secondary))]">Average Engagement Rate</p>
                              <p className="text-3xl font-bold text-green-600">{profile.engagement}</p>
                            </div>
                          </div>
                          <BarChart3 className="w-16 h-16 text-green-200 dark:text-green-800" />
                        </div>
                      </div>

                      {/* Categories / Niches */}
                      <div>
                        <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">Content Categories</label>
                        <div className="flex flex-wrap gap-2 items-center">
                          {profile.categories.map((category) => (
                            <span key={category} className="px-4 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-lg flex items-center gap-2 text-sm font-medium">
                              {category}
                              {editingProfile && (
                                <button
                                  type="button"
                                  onClick={() => setProfile((prev) => ({ ...prev, categories: prev.categories.filter((c) => c !== category) }))}
                                  className="hover:text-blue-900 dark:hover:text-blue-200"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </span>
                          ))}
                          {editingProfile && (() => {
                            const NICHES = ['Fashion & Lifestyle', 'Tech & Gaming', 'Beauty & Makeup', 'Fitness & Health', 'Travel & Adventure', 'Food & Cooking', 'Business & Finance', 'Entertainment'];
                            const available = NICHES.filter((n) => !profile.categories.includes(n));
                            if (available.length === 0) return null;
                            return (
                              <select
                                className="px-3 py-2 border-2 border-dashed border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-secondary))] rounded-lg bg-[rgb(var(--color-background-secondary))] focus:outline-none hover:border-blue-500 hover:text-blue-500 transition-colors text-sm cursor-pointer"
                                value=""
                                onChange={(e) => {
                                  if (!e.target.value) return;
                                  setProfile((prev) => ({ ...prev, categories: [...prev.categories, e.target.value] }));
                                }}
                              >
                                <option value="" className="bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))]">
                                  + Add Category
                                </option>
                                {available.map((n) => (
                                  <option key={n} value={n} className="bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))]">
                                    {n}
                                  </option>
                                ))}
                              </select>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Campaign Details Modal */}
      <CampaignDetailsModal
        isOpen={showDetailsModal}
        campaign={selectedCampaign?.rawCampaign || selectedCampaign}
        hasApplied={selectedCampaign ? appliedCampaignIds.includes(selectedCampaign.id) : false}
        onClose={() => setShowDetailsModal(false)}
        onApply={() => {
          setShowDetailsModal(false);
          setShowApplicationModal(true);
        }}
      />

      {/* Campaign Application Modal */}
      <AnimatePresence>
        {showApplicationModal && selectedCampaign && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowApplicationModal(false)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[rgb(var(--color-background-secondary))] rounded-2xl border border-[rgb(var(--color-border-light))] w-full max-w-3xl max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-[rgb(var(--color-background-secondary))] border-b border-[rgb(var(--color-border-light))] px-8 py-6 z-10">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-[rgb(var(--color-text-primary))]">Apply for Campaign</h2>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowApplicationModal(false)}
                    className="p-2 hover:bg-[rgb(var(--color-background-tertiary))] rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5 text-[rgb(var(--color-text-secondary))]" />
                  </motion.button>
                </div>
              </div>

              <div className="p-8 space-y-6">
                <div className="flex items-center gap-4 p-4 bg-[rgb(var(--color-background-tertiary))] rounded-xl">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl flex items-center justify-center text-2xl overflow-hidden">
                    {selectedCampaign.brandLogo
                      ? <img src={selectedCampaign.brandLogo} alt="Brand logo" className="w-full h-full object-cover" />
                      : '🎯'}
                  </div>
                  <div>
                    <h3 className="font-semibold text-[rgb(var(--color-text-primary))]">{selectedCampaign.brandName}</h3>
                    <p className="text-sm text-[rgb(var(--color-text-secondary))]">{selectedCampaign.title}</p>
                  </div>
                </div>

                {/* Application Form */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">
                      Cover Letter <span className="text-xs font-normal text-[rgb(var(--color-text-tertiary))] ml-1">(Optional)</span>
                    </label>
                    <textarea
                      value={applicationData.coverLetter}
                      onChange={(e) => setApplicationData({...applicationData, coverLetter: e.target.value})}
                      placeholder="Tell the brand why you're the perfect fit for this campaign..."
                      rows={4}
                      className="w-full px-4 py-3 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-[rgb(var(--color-text-tertiary))] resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">
                      Proposed Content Strategy <span className="text-xs font-normal text-[rgb(var(--color-text-tertiary))] ml-1">(Optional)</span>
                    </label>
                    <textarea
                      value={applicationData.proposedContent}
                      onChange={(e) => setApplicationData({...applicationData, proposedContent: e.target.value})}
                      placeholder="Describe the content you plan to create for this campaign..."
                      rows={4}
                      className="w-full px-4 py-3 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-[rgb(var(--color-text-tertiary))] resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">
                      Deliverables <span className="text-xs font-normal text-[rgb(var(--color-text-tertiary))] ml-1">(Optional)</span>
                    </label>
                    <textarea
                      value={applicationData.deliverables}
                      onChange={(e) => setApplicationData({...applicationData, deliverables: e.target.value})}
                      placeholder="List the deliverables you'll provide (e.g., 3 Instagram posts, 2 Stories, 1 Reel)..."
                      rows={3}
                      className="w-full px-4 py-3 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-[rgb(var(--color-text-tertiary))] resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">
                      Proposed Timeline <span className="text-xs font-normal text-[rgb(var(--color-text-tertiary))] ml-1">(Optional)</span>
                    </label>
                    <textarea
                      value={applicationData.timeline}
                      onChange={(e) => setApplicationData({...applicationData, timeline: e.target.value})}
                      placeholder="When will you deliver each piece of content?..."
                      rows={3}
                      className="w-full px-4 py-3 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-[rgb(var(--color-text-tertiary))] resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[rgb(var(--color-text-primary))] mb-2">
                      Social Media Links <span className="text-xs font-normal text-[rgb(var(--color-text-tertiary))] ml-1">(Optional)</span>
                    </label>
                    <textarea
                      value={applicationData.socialLinks}
                      onChange={(e) => setApplicationData({...applicationData, socialLinks: e.target.value})}
                      placeholder="Provide links to your social media profiles..."
                      rows={3}
                      className="w-full px-4 py-3 bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-[rgb(var(--color-text-tertiary))] resize-none"
                    />
                  </div>
                </div>

                {applyError && (
                  <p className="text-red-600 dark:text-red-400 text-sm px-8">{applyError}</p>
                )}
                {/* Submit Button */}
                <div className="flex gap-3 pt-4 border-t border-[rgb(var(--color-border-light))] px-8 pb-8">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowApplicationModal(false)}
                    className="flex-1 py-3 bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-primary))] rounded-xl hover:bg-[rgb(var(--color-background-primary))] transition-colors font-medium"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleSubmitApplication}
                    disabled={applySubmitting}
                    className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-colors font-medium flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Send className="w-5 h-5" />
                    {applySubmitting ? 'Submitting...' : 'Submit Application'}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
