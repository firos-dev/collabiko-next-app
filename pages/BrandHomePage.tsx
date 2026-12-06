import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users,
  Briefcase,
  X,
  Check,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  Star,
  TrendingUp,
  MessageSquare,
  DollarSign,
  Calendar,
  Layers,
  Search,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Filter,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { DashboardHeader } from '../components/DashboardHeader';
import { BrandPageHeader } from '../components/BrandPageHeader';
import { CampaignCard } from '../components/CampaignCard';
import { CampaignDetailsModal, PlatformIcon } from '../components/CampaignDetailsModal';
import { InfluencerAvatar } from '../components/InfluencerAvatar';
import { normalizePlatformName } from '../src/constants/platforms';
import {
  getMyBrandCampaigns,
  getCampaignApplications,
  updateCampaign,
  updateApplicationStatus,
  type ApiCampaign,
  type ApiApplication,
  type UpdateCampaignPayload,
} from '../src/api/campaigns';
import { ApiError } from '../src/api/http';

interface BrandHomePageProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export function BrandHomePage({ theme, toggleTheme }: BrandHomePageProps) {
  const [campaigns, setCampaigns] = useState<ApiCampaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyBrandCampaigns()
      .then((data) => {
        setCampaigns(data.items ?? []);
      })
      .catch(() => setCampaigns([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[rgb(var(--color-background-primary))]">
      <DashboardHeader
        userType="brand"
        theme={theme}
        toggleTheme={toggleTheme}
        showBackButton={false}
      />

      {/* Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-8">
        {/* Page Header */}
        <BrandPageHeader
          title="Home"
          subtitle={`${campaigns.length} campaign${campaigns.length !== 1 ? 's' : ''}`}
          activeTab="home"
        />

        {/* Loading */}
        {loading && (
          <div className="text-center py-16 text-[rgb(var(--color-text-secondary))]">
            Loading campaigns...
          </div>
        )}

        {/* Empty */}
        {!loading && campaigns.length === 0 && (
          <div className="text-center py-16">
            <Briefcase className="w-16 h-16 text-[rgb(var(--color-text-tertiary))] mx-auto mb-4" />
            <p className="text-[rgb(var(--color-text-secondary))] text-lg">No campaigns yet</p>
            <p className="text-[rgb(var(--color-text-tertiary))] text-sm mt-2">
              Create your first campaign to get started
            </p>
          </div>
        )}

        {/* Campaign grid */}
        {!loading && campaigns.length > 0 && (
          <CampaignGrid campaigns={campaigns} setCampaigns={setCampaigns} />
        )}
      </main>

    </div>
  );
}

// ---------------------------------------------------------------------------
// CampaignGrid
// ---------------------------------------------------------------------------

interface CampaignGridProps {
  campaigns: ApiCampaign[];
  setCampaigns: React.Dispatch<React.SetStateAction<ApiCampaign[]>>;
}

function CampaignGrid({ campaigns, setCampaigns }: CampaignGridProps) {
  const [selectedCampaign, setSelectedCampaign] = useState<ApiCampaign | null>(null);
  const [showApplicationsModal, setShowApplicationsModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);

  const handleStatusChange = async (campaign: ApiCampaign, newStatus: string) => {
    setStatusUpdating(campaign.id);
    try {
      const updated = await updateCampaign(campaign.id, {
        status: newStatus as UpdateCampaignPayload['status'],
      });
      if (updated) {
        setCampaigns((prev) =>
          prev.map((c) => (c.id === campaign.id ? { ...c, status: updated.status } : c))
        );
      }
    } catch {
      // revert is automatic — state unchanged on error
    } finally {
      setStatusUpdating(null);
    }
  };

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {campaigns.map((campaign) => (
          <CampaignCard
            key={campaign.id}
            campaign={campaign}
            role="brand"
            statusUpdating={statusUpdating === campaign.id}
            onStatusChange={(newStatus) => handleStatusChange(campaign, newStatus)}
            onViewDetails={() => {
              setSelectedCampaign(campaign);
              setShowDetailsModal(true);
            }}
            onEdit={() => {
              window.history.pushState({}, '', `/edit-campaign?id=${campaign.id}`);
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            onViewApplications={() => {
              setSelectedCampaign(campaign);
              setShowApplicationsModal(true);
            }}
          />
        ))}
      </div>

      {/* Campaign Details Modal (same view as influencer) */}
      <CampaignDetailsModal
        isOpen={showDetailsModal}
        campaign={selectedCampaign}
        role="brand"
        onClose={() => {
          setShowDetailsModal(false);
          setSelectedCampaign(null);
        }}
        onEdit={(c) => {
          setShowDetailsModal(false);
          window.history.pushState({}, '', `/edit-campaign?id=${c.id}`);
          window.dispatchEvent(new PopStateEvent('popstate'));
        }}
        onViewApplications={(c) => {
          setShowDetailsModal(false);
          setSelectedCampaign(c);
          setShowApplicationsModal(true);
        }}
      />

      {/* Applications Modal */}
      <AnimatePresence>
        {showApplicationsModal && selectedCampaign && (
          <ApplicationsModal
            key="apps-modal"
            campaign={selectedCampaign}
            onClose={() => {
              setShowApplicationsModal(false);
              setSelectedCampaign(null);
            }}
            onApplicationStatusChange={() => {}}
          />
        )}
      </AnimatePresence>
    </>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// ---------------------------------------------------------------------------
// ApplicationsModal
// ---------------------------------------------------------------------------

function ApplicationsModal({ campaign, onClose, onApplicationStatusChange }: {
  campaign: ApiCampaign;
  onClose: () => void;
  onApplicationStatusChange: (appId: string, status: string) => void;
}) {
  const [applications, setApplications] = useState<ApiApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const fetchApplications = () => {
    setLoading(true);
    setError(null);
    getCampaignApplications(campaign.id)
      .then((data) => setApplications(data.items ?? []))
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) return;
        setError('Failed to load applications. Please try again.');
      })
      .finally(() => setLoading(false));
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchApplications(); }, [campaign.id]);

  const handleAction = async (app: ApiApplication, status: 'accepted' | 'rejected') => {
    setActionLoading(app.id);
    try {
      await updateApplicationStatus(campaign.id, app.id, status);
      setApplications(prev => prev.map(a => a.id === app.id ? { ...a, status } : a));
      onApplicationStatusChange(app.id, status);
    } catch {
      // keep existing status on error
    } finally {
      setActionLoading(null);
    }
  };

  const handleNavigateToProfile = (influencerId: string) => {
    window.history.pushState({}, '', `/influencer-profile/${influencerId}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo(0, 0);
  };

  // Status counts
  const pendingCount = useMemo(
    () => applications.filter(a => a.status === 'pending').length,
    [applications]
  );
  const acceptedCount = useMemo(
    () => applications.filter(a => a.status === 'accepted').length,
    [applications]
  );
  const rejectedCount = useMemo(
    () => applications.filter(a => a.status === 'rejected').length,
    [applications]
  );

  // Filtered applications
  const filteredApplications = useMemo(() => {
    return applications.filter(app => {
      // Status filter
      if (statusFilter !== 'all' && app.status !== statusFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const username = app.influencer?.username?.toLowerCase() ?? '';
        const name = app.influencer?.name?.toLowerCase() ?? '';
        const bio = app.influencer?.bio?.toLowerCase() ?? '';
        const coverLetter = app.coverLetter?.toLowerCase() ?? '';
        const platforms = (app.influencer?.platforms ?? []).map(p => p.platform.toLowerCase()).join(' ');
        const niches = (app.influencer?.niches ?? []).map(n => n.toLowerCase()).join(' ');

        return (
          username.includes(query) ||
          name.includes(query) ||
          bio.includes(query) ||
          coverLetter.includes(query) ||
          platforms.includes(query) ||
          niches.includes(query)
        );
      }
      return true;
    });
  }, [applications, statusFilter, searchQuery]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4 md:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 16 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[rgb(var(--color-background-secondary))] rounded-2xl sm:rounded-3xl border border-[rgb(var(--color-border-light))] w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Sticky Header */}
        <div className="sticky top-0 bg-[rgb(var(--color-background-secondary))]/95 backdrop-blur-md border-b border-[rgb(var(--color-border-light))] px-6 sm:px-8 py-5 z-20 flex items-center justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-md flex-shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-[rgb(var(--color-text-primary))] truncate">
                  Campaign Applications
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-secondary))] border border-[rgb(var(--color-border-light))]">
                  {applications.length} total
                </span>
              </div>
              <p className="text-xs text-[rgb(var(--color-text-secondary))] truncate mt-0.5">
                Campaign: <span className="font-semibold text-[rgb(var(--color-text-primary))]">{campaign.title}</span>
                {campaign.budget ? ` • Budget: ${campaign.budget}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={fetchApplications}
              disabled={loading}
              title="Refresh applications"
              className="p-2 hover:bg-[rgb(var(--color-background-tertiary))] rounded-xl text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </motion.button>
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
        </div>

        {/* Filters & Search Toolbar */}
        <div className="px-6 sm:px-8 py-3.5 bg-[rgb(var(--color-background-secondary))]/50 border-b border-[rgb(var(--color-border-light))] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                statusFilter === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))]'
              }`}
            >
              All <span className="opacity-80">({applications.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('pending')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                statusFilter === 'pending'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))]'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusFilter === 'pending' ? 'bg-white' : 'bg-amber-500'}`} />
              Pending <span className="opacity-80">({pendingCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('accepted')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                statusFilter === 'accepted'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))]'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusFilter === 'accepted' ? 'bg-white' : 'bg-emerald-500'}`} />
              Accepted <span className="opacity-80">({acceptedCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('rejected')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                statusFilter === 'rejected'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-secondary))] hover:text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-light))]'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusFilter === 'rejected' ? 'bg-white' : 'bg-rose-500'}`} />
              Declined <span className="opacity-80">({rejectedCount})</span>
            </button>
          </div>

          {/* Search Box */}
          <div className="relative min-w-[200px] sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[rgb(var(--color-text-tertiary))]" />
            <input
              type="text"
              placeholder="Search applicants..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-primary))] placeholder:text-[rgb(var(--color-text-tertiary))] focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-primary))]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 sm:p-8 space-y-4 overflow-y-auto flex-1">
          {/* Loading Skeleton */}
          {loading && (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="p-5 sm:p-6 bg-[rgb(var(--color-background-primary))] rounded-2xl border border-[rgb(var(--color-border-light))] animate-pulse space-y-3"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-[rgb(var(--color-background-tertiary))]" />
                    <div className="flex-1 space-y-2">
                      <div className="w-40 h-4 bg-[rgb(var(--color-background-tertiary))] rounded" />
                      <div className="w-24 h-3 bg-[rgb(var(--color-background-tertiary))] rounded" />
                    </div>
                  </div>
                  <div className="w-full h-12 bg-[rgb(var(--color-background-tertiary))] rounded-xl" />
                </div>
              ))}
            </div>
          )}

          {/* Error State */}
          {error && !loading && (
            <div className="text-center py-12 px-4">
              <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-3">
                <AlertCircle className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-red-600 dark:text-red-400 mb-4">{error}</p>
              <motion.button
                onClick={fetchApplications}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs hover:bg-blue-500 transition-colors"
              >
                Try Again
              </motion.button>
            </div>
          )}

          {/* Empty Applications State */}
          {!loading && !error && applications.length === 0 && (
            <div className="text-center py-16 px-4">
              <div className="w-16 h-16 rounded-3xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[rgb(var(--color-text-tertiary))] flex items-center justify-center mx-auto mb-4 shadow-sm">
                <Users className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-[rgb(var(--color-text-primary))] mb-1">
                No applications yet
              </h3>
              <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))] max-w-sm mx-auto">
                Influencers interested in your campaign will appear here once they apply.
              </p>
            </div>
          )}

          {/* Empty Filter / Search Results */}
          {!loading && !error && applications.length > 0 && filteredApplications.length === 0 && (
            <div className="text-center py-12 px-4">
              <div className="w-12 h-12 rounded-2xl bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-tertiary))] flex items-center justify-center mx-auto mb-3">
                <Filter className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-[rgb(var(--color-text-primary))] mb-1">
                No matching applications
              </h3>
              <p className="text-xs text-[rgb(var(--color-text-secondary))] mb-4">
                No applications match your active filters or search terms.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
              >
                Reset filters & search
              </button>
            </div>
          )}

          {/* Applications Cards List */}
          {!loading && !error && filteredApplications.length > 0 && (
            <div className="space-y-4">
              <AnimatePresence mode="popLayout">
                {filteredApplications.map((app) => (
                  <ApplicationItemCard
                    key={app.id}
                    app={app}
                    actionLoading={actionLoading === app.id}
                    onAction={handleAction}
                    onNavigateToProfile={handleNavigateToProfile}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// ApplicationItemCard
// ---------------------------------------------------------------------------

function ApplicationItemCard({
  app,
  actionLoading,
  onAction,
  onNavigateToProfile,
}: {
  app: ApiApplication;
  actionLoading: boolean;
  onAction: (app: ApiApplication, status: 'accepted' | 'rejected') => void;
  onNavigateToProfile: (influencerId: string) => void;
}) {
  const [pitchExpanded, setPitchExpanded] = useState(false);
  const inf = app.influencer;
  const displayName = inf?.name || (inf?.username ? `@${inf.username}` : 'Influencer');

  const isPending = app.status === 'pending';
  const isAccepted = app.status === 'accepted';
  const isRejected = app.status === 'rejected';

  const coverLetter = app.coverLetter?.trim();
  const isLongPitch = !!coverLetter && coverLetter.length > 220;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="p-5 sm:p-6 bg-[rgb(var(--color-background-primary))] rounded-2xl border border-[rgb(var(--color-border-light))] hover:border-[rgb(var(--color-border-medium))] shadow-xs hover:shadow-md transition-all space-y-4"
    >
      {/* Top row: Avatar + Name + Badges + Status */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
          {/* Avatar */}
          <div
            onClick={() => inf?.id && onNavigateToProfile(inf.id)}
            className={`relative flex-shrink-0 ${inf?.id ? 'cursor-pointer group' : ''}`}
            title={inf?.id ? 'View influencer profile' : undefined}
          >
            <InfluencerAvatar
              src={inf?.avatarUrl}
              alt={displayName}
              name={inf?.name || displayName}
              username={inf?.username}
              bio={inf?.bio || undefined}
              niches={inf?.niches}
              verified={inf?.verified}
              size="md"
              className="ring-2 ring-[rgb(var(--color-border-light))] group-hover:ring-blue-500 transition-all shadow-xs"
            />
          </div>

          {/* Name & Handles */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3
                onClick={() => inf?.id && onNavigateToProfile(inf.id)}
                className={`font-bold text-base sm:text-lg text-[rgb(var(--color-text-primary))] truncate ${
                  inf?.id ? 'cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors' : ''
                }`}
              >
                {displayName}
              </h3>
              {inf?.username && (
                <span className="text-xs sm:text-sm text-[rgb(var(--color-text-tertiary))] font-medium truncate">
                  @{inf.username}
                </span>
              )}
            </div>

            {/* Sub-meta: Location & Applied date */}
            <div className="flex items-center gap-3 text-xs text-[rgb(var(--color-text-secondary))] mt-1 flex-wrap">
              {inf?.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[rgb(var(--color-text-tertiary))]" />
                  {inf.location}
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

        {/* Top-Right Status Badge */}
        <div className="flex items-center self-start sm:self-auto">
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
          {isPending && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Pending Review
            </span>
          )}
        </div>
      </div>

      {/* Influencer Short Details / Metrics */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {/* Followers Badge */}
        {inf?.totalFollowers != null && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] text-xs font-semibold text-[rgb(var(--color-text-primary))] shadow-2xs">
            <Users className="w-3.5 h-3.5 text-blue-500" />
            <span>{formatFollowers(inf.totalFollowers)}</span>
            <span className="text-[rgb(var(--color-text-tertiary))] font-normal">followers</span>
          </div>
        )}

        {/* Engagement Rate */}
        {inf?.avgEngagement && (
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-green-500/10 border border-green-500/20 text-xs font-semibold text-green-700 dark:text-green-400">
            <TrendingUp className="w-3.5 h-3.5 text-green-500" />
            <span>{inf.avgEngagement}% engagement</span>
          </div>
        )}

        {/* Rating */}
        {inf?.rating && (
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs font-semibold text-amber-700 dark:text-amber-400">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{inf.rating}</span>
            {inf.reviewsCount ? (
              <span className="text-[rgb(var(--color-text-tertiary))] font-normal">({inf.reviewsCount})</span>
            ) : null}
          </div>
        )}

        {/* Collaborations Count */}
        {inf?.collaborationsCount ? (
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-500/10 border border-purple-500/20 text-xs font-medium text-purple-700 dark:text-purple-400">
            <Sparkles className="w-3.5 h-3.5 text-purple-500" />
            <span>{inf.collaborationsCount} collabs</span>
          </div>
        ) : null}

        {/* Platform chips */}
        {inf?.platforms && inf.platforms.length > 0 && inf.platforms.map((p, idx) => (
          <div
            key={idx}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] text-xs font-medium text-[rgb(var(--color-text-secondary))]"
          >
            <PlatformIcon name={p.platform} className="w-3.5 h-3.5 text-[rgb(var(--color-text-primary))]" />
            <span>{normalizePlatformName(p.platform)}</span>
            {p.followers && (
              <span className="text-[rgb(var(--color-text-tertiary))] text-2xs">
                • {formatFollowers(p.followers)}
              </span>
            )}
          </div>
        ))}

        {/* Niches */}
        {inf?.niches && inf.niches.length > 0 && inf.niches.slice(0, 3).map((niche, idx) => (
          <span
            key={idx}
            className="px-2 py-0.5 rounded-md bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-secondary))] text-xs font-medium"
          >
            #{niche}
          </span>
        ))}
      </div>

      {/* Bio (if available) */}
      {inf?.bio && (
        <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))] line-clamp-2 leading-relaxed bg-[rgb(var(--color-background-secondary))]/40 p-3 rounded-xl border border-[rgb(var(--color-border-light))]">
          {inf.bio}
        </p>
      )}

      {/* Proposal & Pitch Section */}
      {(coverLetter || app.proposedPrice || app.timeline || app.deliverables) && (
        <div className="p-4 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] space-y-2.5">
          {/* Key proposal specs */}
          {(app.proposedPrice || app.timeline || app.deliverables) && (
            <div className="flex flex-wrap items-center gap-2 pb-1 border-b border-[rgb(var(--color-border-light))]">
              {app.proposedPrice && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-400 text-xs font-semibold">
                  <DollarSign className="w-3.5 h-3.5" />
                  Proposed Rate: {app.proposedPrice}
                </span>
              )}
              {app.timeline && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-secondary))] text-xs font-medium">
                  <Calendar className="w-3.5 h-3.5 text-[rgb(var(--color-text-tertiary))]" />
                  Timeline: {app.timeline}
                </span>
              )}
              {app.deliverables && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[rgb(var(--color-background-tertiary))] text-[rgb(var(--color-text-secondary))] text-xs font-medium">
                  <Layers className="w-3.5 h-3.5 text-[rgb(var(--color-text-tertiary))]" />
                  Deliverables: {app.deliverables}
                </span>
              )}
            </div>
          )}

          {/* Cover Letter / Pitch */}
          {coverLetter && (
            <div>
              <div className="flex items-center gap-1.5 text-2xs font-bold text-[rgb(var(--color-text-tertiary))] uppercase tracking-wider mb-1">
                <MessageSquare className="w-3 h-3 text-blue-500" />
                Cover Letter / Pitch
              </div>
              <p
                className={`text-xs sm:text-sm text-[rgb(var(--color-text-primary))] leading-relaxed ${
                  !pitchExpanded && isLongPitch ? 'line-clamp-3' : ''
                }`}
              >
                "{coverLetter}"
              </p>
              {isLongPitch && (
                <button
                  type="button"
                  onClick={() => setPitchExpanded(!pitchExpanded)}
                  className="mt-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                >
                  {pitchExpanded ? (
                    <>Show less <ChevronUp className="w-3 h-3" /></>
                  ) : (
                    <>Read full pitch <ChevronDown className="w-3 h-3" /></>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Card Actions Footer */}
      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[rgb(var(--color-border-light))]">
        {/* Left: View Profile Button */}
        <div>
          {inf?.id ? (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigateToProfile(inf.id)}
              className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[rgb(var(--color-background-secondary))] hover:bg-[rgb(var(--color-background-tertiary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] flex items-center justify-center gap-2 transition-all shadow-2xs hover:shadow-xs group"
            >
              <span>View Creator Profile</span>
              <ExternalLink className="w-3.5 h-3.5 text-[rgb(var(--color-text-tertiary))] group-hover:text-blue-500 transition-colors" />
            </motion.button>
          ) : (
            <span className="text-xs text-[rgb(var(--color-text-tertiary))]">
              Profile details unavailable
            </span>
          )}
        </div>

        {/* Right: Decision Actions */}
        <div className="flex items-center justify-end gap-2.5">
          {isPending && (
            <>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                disabled={actionLoading}
                onClick={() => onAction(app, 'rejected')}
                className="flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Decline</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                disabled={actionLoading}
                onClick={() => onAction(app, 'accepted')}
                className="flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs hover:shadow-emerald-500/20 flex items-center justify-center gap-1.5 disabled:opacity-50 transition-all"
              >
                {actionLoading ? (
                  <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                )}
                <span>Accept</span>
              </motion.button>
            </>
          )}

          {isAccepted && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Ready for collaboration
              </span>
            </div>
          )}

          {isRejected && (
            <span className="text-xs text-[rgb(var(--color-text-tertiary))] italic">
              Application was declined
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

