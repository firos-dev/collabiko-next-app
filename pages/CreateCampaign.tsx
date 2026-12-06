import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Minus,
  Trash2,
  DollarSign,
  Calendar,
  Users,
  Target,
  TrendingUp,
  Sparkles,
  FileText,
  ArrowRight,
  ArrowLeft,
  Gift,
  Crown,
  Percent,
  Globe,
  MapPin,
  Layers,
  ShoppingBag,
  Info,
  Check,
  AlertCircle,
  X
} from 'lucide-react';
import { DashboardHeader } from '../components/DashboardHeader';
import { BrandPageHeader } from '../components/BrandPageHeader';
import { createCampaign, getCampaign, updateCampaign } from '../src/api/campaigns';
import { ApiError } from '../src/api/http';
import { SOCIAL_PLATFORMS, PlatformIcon, normalizePlatformName } from '../src/constants/platforms';

// --- Constants & Options ---

export const CAMPAIGN_TYPES = [
  {
    id: 'Paid Collaboration',
    title: 'Paid Collaboration',
    description: 'Fixed or ranged monetary compensation for sponsored creator content.',
    icon: DollarSign,
    color: 'from-blue-600 to-indigo-600',
    badge: 'Standard / Most Popular'
  },
  {
    id: 'Barter Collaboration',
    title: 'Barter Collaboration',
    description: 'Provide free products, stays, services, or experiences in exchange for posts.',
    icon: Gift,
    color: 'from-emerald-600 to-teal-600',
    badge: 'Product / Service Exchange'
  },
  {
    id: 'Affiliate Partnership',
    title: 'Affiliate Partnership',
    description: 'Performance-driven campaign with percentage or fixed commission per sale/lead.',
    icon: Percent,
    color: 'from-violet-600 to-purple-600',
    badge: 'Commission Based'
  },
  {
    id: 'Long Term Ambassador',
    title: 'Long Term Ambassador',
    description: 'Ongoing brand representation with monthly deliverables and retainers.',
    icon: Crown,
    color: 'from-amber-500 to-orange-600',
    badge: 'Multi-Month Retainer'
  },
  {
    id: 'Giveaway Campaign',
    title: 'Giveaway Campaign',
    description: 'Co-host giveaways and contests to drive viral reach, followers, and engagement.',
    icon: Sparkles,
    color: 'from-pink-500 to-rose-600',
    badge: 'High Engagement'
  }
] as const;

export type CampaignTypeId = typeof CAMPAIGN_TYPES[number]['id'];

export const CAMPAIGN_GOALS = [
  'Brand Awareness',
  'Product Launch',
  'Product Promotion',
  'Sales',
  'Lead Generation',
  'App Installs',
  'Service Promotion',
  'Event Promotion',
  'UGC Content Creation',
  'Store Visits'
];

export const NICHES = [
  'Fashion & Lifestyle',
  'Tech & Gaming',
  'Beauty & Makeup',
  'Fitness & Health',
  'Travel & Adventure',
  'Food & Cooking',
  'Business & Finance',
  'Entertainment'
];

export const AVAILABLE_CONTENT_TYPES = [
  'Reel',
  'Photo Post',
  'Video Post',
  'Story',
  'Carousel Post',
  'YouTube Video',
  'YouTube Shorts',
  'TikTok Video',
  'Dedicated Video',
  'Integrated Video',
  'Blog Post',
  'Live Stream'
];

export const BARTER_OFFERING_OPTIONS = [
  'Product',
  'Service',
  'Trip',
  'Stay',
  'Trip + Stay',
  'Event Ticket',
  'Gift Voucher',
  'Restaurant Meal',
  'Spa Session',
  'Gym Membership',
  'Course / Subscription',
  'Software License',
  'Other'
];

export const getBarterOfferingPlaceholder = (type: string): string => {
  switch (type) {
    case 'Product':
      return 'Detail the product name, retail value, model/specifications, color/size options, and delivery/shipment process for the creator...';
    case 'Service':
      return 'Describe the service provided (e.g. 1-on-1 consultation, styling, photoshoot, dental/wellness session), estimated value, and redemption process...';
    case 'Trip':
      return 'Describe the trip itinerary, destination, travel dates, and covered expenses (e.g., flight tickets, airport transfers, activities, meals)...';
    case 'Stay':
      return 'Detail the hotel/resort name, room category, number of nights, guest inclusions (e.g., complimentary breakfast, pool/spa access), and booking dates...';
    case 'Trip + Stay':
      return 'Describe the complete travel & accommodation package, destination, flight tickets, hotel stay duration, and itinerary inclusions...';
    case 'Event Ticket':
      return 'Provide event name, date, venue location, ticket tier (e.g., VIP Pass, All-Access, Front Row), plus-one allowance, and access perks...';
    case 'Gift Voucher':
      return 'Specify the gift card / voucher amount (e.g., $250 store voucher), validity period, and whether it applies online or in-store...';
    case 'Restaurant Meal':
      return 'Describe the dining experience, location, number of guests covered, menu package (e.g., Chef\'s Tasting Menu + Drinks), and reservation terms...';
    case 'Spa Session':
      return 'Detail the spa treatment package (e.g., 90-minute Aromatherapy Massage & Facial), venue location, and package retail value...';
    case 'Gym Membership':
      return 'Describe the gym/fitness studio, membership duration (e.g., 6-Month Premium Pass), personal training sessions, and branch access...';
    case 'Course / Subscription':
      return 'Specify the course title or subscription plan, duration of access, learning resources included, and retail value...';
    case 'Software License':
      return 'Detail the software product, plan tier (e.g., 1-Year Pro / Enterprise License), number of user seats, and license activation process...';
    case 'Other':
      return 'Detail the custom offering, estimated retail value, specifications, and how the creator will receive or redeem this offering...';
    default:
      return 'Detail the retail value, model, color options, shipment process, or package inclusions that influencers will receive...';
  }
};

export const getGiveawayPrizePlaceholder = (type: string): string => {
  switch (type) {
    case 'Product':
      return 'Detail the giveaway prize (e.g., 3x Flagship Smartphones), winner count, retail value, shipping coverage, and eligibility...';
    case 'Gift Voucher':
      return 'Specify the gift card amount per winner, number of winners, store/online redemption terms, and announcement date...';
    case 'Trip':
    case 'Trip + Stay':
    case 'Stay':
      return 'Detail the trip destination, number of nights, winner + companion inclusions, blackout dates, and travel terms...';
    case 'Event Ticket':
      return 'Specify the event name, date, venue, ticket tier, number of winner passes, and entry age restrictions...';
    default:
      return 'Explain total number of winners, prize retail value, eligibility requirements, and winner announcement date...';
  }
};

export const COMMISSION_TYPES = [
  'Percentage',
  'Fixed Amount',
  'Recurring Commission'
];

export const TRACKING_METHODS = [
  'Affiliate Link',
  'Coupon Code',
  'Referral Link',
  'Both'
];

export const AMBASSADOR_DURATIONS = [
  '3 Months',
  '6 Months',
  '12 Months',
  'Custom'
];

export const GIVEAWAY_RULES = [
  {
    id: 'Follow Brand + Follow Influencer - No payment',
    label: 'Follow Brand + Follow Influencer (No payment - Product/Gifts Only)',
    isPaid: false
  },
  {
    id: 'Follow Brand only - payment',
    label: 'Follow Brand Only (Paid Collaboration)',
    isPaid: true
  },
  {
    id: 'Follow brand + Follow influencer - payment',
    label: 'Follow Brand + Follow Influencer (Paid Collaboration)',
    isPaid: true
  },
  {
    id: 'Follow brand only - Barter / Product & benefits, no payment',
    label: 'Follow Brand Only (Product / Benefits Only, No Payment)',
    isPaid: false
  },
  {
    id: 'Follow brand + Follow influencer - Barter / Product & benefits, no payment',
    label: 'Follow Brand + Follow Influencer (Product / Benefits Only, No Payment)',
    isPaid: false
  }
];

export const POPULAR_COUNTRIES = [
  'Worldwide / Any',
  'United States',
  'India',
  'United Kingdom',
  'Canada',
  'Australia',
  'United Arab Emirates',
  'Germany',
  'France',
  'Singapore'
];

export const ALL_COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Antigua and Barbuda',
  'Argentina', 'Armenia', 'Australia', 'Austria', 'Azerbaijan', 'Bahamas', 'Bahrain',
  'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize', 'Benin', 'Bhutan',
  'Bolivia', 'Bosnia and Herzegovina', 'Botswana', 'Brazil', 'Brunei', 'Bulgaria',
  'Burkina Faso', 'Burundi', 'Cabo Verde', 'Cambodia', 'Cameroon', 'Canada',
  'Central African Republic', 'Chad', 'Chile', 'China', 'Colombia', 'Comoros',
  'Congo (Brazzaville)', 'Congo (Kinshasa)', 'Costa Rica', 'Croatia', 'Cuba',
  'Cyprus', 'Czech Republic', 'Denmark', 'Djibouti', 'Dominica', 'Dominican Republic',
  'East Timor (Timor-Leste)', 'Ecuador', 'Egypt', 'El Salvador', 'Equatorial Guinea',
  'Eritrea', 'Estonia', 'Eswatini', 'Ethiopia', 'Fiji', 'Finland', 'France', 'Gabon',
  'Gambia', 'Georgia', 'Germany', 'Ghana', 'Greece', 'Grenada', 'Guatemala', 'Guinea',
  'Guinea-Bissau', 'Guyana', 'Haiti', 'Honduras', 'Hungary', 'Iceland', 'India',
  'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy', 'Ivory Coast (Côte d\'Ivoire)',
  'Jamaica', 'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Kiribati', 'Kosovo', 'Kuwait',
  'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon', 'Lesotho', 'Liberia', 'Libya',
  'Liechtenstein', 'Lithuania', 'Luxembourg', 'Madagascar', 'Malawi', 'Malaysia',
  'Maldives', 'Mali', 'Malta', 'Marshall Islands', 'Mauritania', 'Mauritius', 'Mexico',
  'Micronesia', 'Moldova', 'Monaco', 'Mongolia', 'Montenegro', 'Morocco', 'Mozambique',
  'Myanmar', 'Namibia', 'Nauru', 'Nepal', 'Netherlands', 'New Zealand', 'Nicaragua',
  'Niger', 'Nigeria', 'North Korea', 'North Macedonia', 'Norway', 'Oman', 'Pakistan',
  'Palau', 'Palestine', 'Panama', 'Papua New Guinea', 'Paraguay', 'Peru', 'Philippines',
  'Poland', 'Portugal', 'Qatar', 'Romania', 'Russia', 'Rwanda', 'Saint Kitts and Nevis',
  'Saint Lucia', 'Saint Vincent and the Grenadines', 'Samoa', 'San Marino',
  'Sao Tome and Principe', 'Saudi Arabia', 'Senegal', 'Serbia', 'Seychelles',
  'Sierra Leone', 'Singapore', 'Slovakia', 'Slovenia', 'Solomon Islands', 'Somalia',
  'South Africa', 'South Korea', 'South Sudan', 'Spain', 'Sri Lanka', 'Sudan',
  'Suriname', 'Sweden', 'Switzerland', 'Syria', 'Taiwan', 'Tajikistan', 'Tanzania',
  'Thailand', 'Togo', 'Tonga', 'Trinidad and Tobago', 'Tunisia', 'Turkey',
  'Turkmenistan', 'Tuvalu', 'Uganda', 'Ukraine', 'United Arab Emirates',
  'United Kingdom', 'United States', 'Uruguay', 'Uzbekistan', 'Vanuatu', 'Vatican City',
  'Venezuela', 'Vietnam', 'Yemen', 'Zambia', 'Zimbabwe'
];

export const COUNTRIES_DATA: Record<string, string[]> = {
  'United States': ['All States', 'California', 'New York', 'Texas', 'Florida', 'Illinois', 'Pennsylvania', 'Ohio', 'Georgia', 'North Carolina', 'Washington'],
  'India': ['All States', 'Maharashtra', 'Karnataka', 'Delhi (NCR)', 'Tamil Nadu', 'Kerala', 'Telangana', 'Uttar Pradesh', 'Gujarat', 'West Bengal', 'Punjab', 'Rajasthan'],
  'United Kingdom': ['All Regions', 'Greater London', 'South East', 'North West', 'Scotland', 'Wales', 'West Midlands', 'Yorkshire', 'Northern Ireland'],
  'Canada': ['All Provinces', 'Ontario', 'Quebec', 'British Columbia', 'Alberta', 'Manitoba', 'Saskatchewan', 'Nova Scotia'],
  'Australia': ['All States', 'New South Wales', 'Victoria', 'Queensland', 'Western Australia', 'South Australia', 'Tasmania'],
  'United Arab Emirates': ['All Emirates', 'Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Ras Al Khaimah'],
  'Germany': ['All States', 'Bavaria', 'Berlin', 'North Rhine-Westphalia', 'Baden-Württemberg', 'Hesse', 'Hamburg'],
  'France': ['All Regions', 'Île-de-France (Paris)', 'Auvergne-Rhône-Alpes', 'Provence-Alpes-Côte d\'Azur', 'Nouvelle-Aquitaine', 'Occitanie'],
  'Singapore': ['All Areas', 'Central Region', 'East Region', 'North Region', 'North-East Region', 'West Region'],
  'Brazil': ['All States', 'São Paulo', 'Rio de Janeiro', 'Minas Gerais', 'Bahia', 'Paraná', 'Rio Grande do Sul'],
  'Japan': ['All Prefectures', 'Tokyo', 'Osaka', 'Kanagawa', 'Aichi', 'Hokkaido', 'Fukuoka', 'Kyoto'],
  'Mexico': ['All States', 'Mexico City', 'Jalisco (Guadalajara)', 'Nuevo León (Monterrey)', 'Puebla', 'Yucatán'],
  'Saudi Arabia': ['All Regions', 'Riyadh', 'Makkah (Jeddah)', 'Eastern Province', 'Madinah', 'Asir'],
  'Spain': ['All Regions', 'Madrid', 'Catalonia (Barcelona)', 'Andalusia', 'Valencia', 'Basque Country'],
  'Italy': ['All Regions', 'Lombardy (Milan)', 'Lazio (Rome)', 'Veneto', 'Emilia-Romagna', 'Tuscany'],
  'Worldwide / Any': ['Any State / Global']
};

export interface CurrencyInfo {
  code: string;
  symbol: string;
  label: string;
}

export const COUNTRY_CURRENCIES: Record<string, CurrencyInfo> = {
  'United States': { code: 'USD', symbol: '$', label: 'USD ($)' },
  'India': { code: 'INR', symbol: '₹', label: 'INR (₹)' },
  'United Kingdom': { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  'Canada': { code: 'CAD', symbol: 'CA$', label: 'CAD (CA$)' },
  'Australia': { code: 'AUD', symbol: 'A$', label: 'AUD (A$)' },
  'United Arab Emirates': { code: 'AED', symbol: 'AED', label: 'AED (د.إ)' },
  'Germany': { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  'France': { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  'Italy': { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  'Spain': { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  'Netherlands': { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  'Belgium': { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  'Austria': { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  'Ireland': { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  'Portugal': { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  'Singapore': { code: 'SGD', symbol: 'S$', label: 'SGD (S$)' },
  'Japan': { code: 'JPY', symbol: '¥', label: 'JPY (¥)' },
  'Switzerland': { code: 'CHF', symbol: 'CHF', label: 'CHF (CHF)' },
  'Saudi Arabia': { code: 'SAR', symbol: 'SAR', label: 'SAR (﷼)' },
  'Brazil': { code: 'BRL', symbol: 'R$', label: 'BRL (R$)' },
  'Mexico': { code: 'MXN', symbol: 'MX$', label: 'MXN (MX$)' },
  'Worldwide / Any': { code: 'USD', symbol: '$', label: 'USD ($)' }
};

export const SUPPORTED_CURRENCIES: CurrencyInfo[] = [
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'INR', symbol: '₹', label: 'INR (₹)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'CAD', symbol: 'CA$', label: 'CAD (CA$)' },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)' },
  { code: 'AED', symbol: 'AED', label: 'AED (د.إ)' },
  { code: 'SGD', symbol: 'S$', label: 'SGD (S$)' },
  { code: 'SAR', symbol: 'SAR', label: 'SAR (﷼)' },
  { code: 'JPY', symbol: '¥', label: 'JPY (¥)' },
  { code: 'CHF', symbol: 'CHF', label: 'CHF (CHF)' },
  { code: 'BRL', symbol: 'R$', label: 'BRL (R$)' },
  { code: 'MXN', symbol: 'MX$', label: 'MXN (MX$)' }
];

export const GENDER_OPTIONS = ['Any', 'Male', 'Female', 'Mixed'];
export const AGE_OPTIONS = ['18-24', '25-34', '35-44'];
export const LANGUAGE_OPTIONS = ['English', 'Hindi', 'Malayalam', 'Tamil'];

export interface DeliverableCartItem {
  type: string;
  quantity: number;
}

interface CreateCampaignProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  isEditMode?: boolean;
}

export function CreateCampaign({ theme, toggleTheme, isEditMode }: CreateCampaignProps) {
  // Check if editing via prop, query param (?id=xxx), or pathname (/edit-campaign/xxx)
  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const queryId = searchParams?.get('id') || null;
  const pathParts = typeof window !== 'undefined' ? window.location.pathname.split('/').filter(Boolean) : [];
  const pathId = pathParts[0] === 'edit-campaign' && pathParts[1] ? pathParts[1] : null;
  const editCampaignId = queryId || pathId || (isEditMode ? queryId : null);
  const isEditing = Boolean(editCampaignId || isEditMode);

  const [loadingInitial, setLoadingInitial] = useState(Boolean(editCampaignId));
  const [loadError, setLoadError] = useState<string | null>(null);

  // Current wizard step (1, 2, or 3)
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Step 1: Campaign Essentials
  const [title, setTitle] = useState('');
  const [campaignType, setCampaignType] = useState<CampaignTypeId>('Paid Collaboration');
  const [campaignGoal, setCampaignGoal] = useState(CAMPAIGN_GOALS[0]);
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  // Step 2: Shared Fields
  const [niche, setNiche] = useState('Fashion & Lifestyle');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['Instagram']);
  const [influencersNeeded, setInfluencersNeeded] = useState<number>(3);
  const [deliverablesCart, setDeliverablesCart] = useState<DeliverableCartItem[]>([
    { type: 'Reel', quantity: 1 }
  ]);

  // Step 2: Paid Collaboration fields
  const [minBudget, setMinBudget] = useState('500');
  const [maxBudget, setMaxBudget] = useState('1500');
  const [isNegotiable, setIsNegotiable] = useState(false);

  // Step 2: Barter Collaboration fields
  const [barterOfferingType, setBarterOfferingType] = useState(BARTER_OFFERING_OPTIONS[0]);
  const [otherOffering, setOtherOffering] = useState('');
  const [barterDescription, setBarterDescription] = useState('');

  // Step 2: Affiliate Partnership fields
  const [promotedProduct, setPromotedProduct] = useState('');
  const [commissionType, setCommissionType] = useState(COMMISSION_TYPES[0]);
  const [commissionValue, setCommissionValue] = useState('10%');
  const [trackingMethod, setTrackingMethod] = useState(TRACKING_METHODS[0]);

  // Step 2: Long Term Ambassador fields
  const [ambassadorDuration, setAmbassadorDuration] = useState(AMBASSADOR_DURATIONS[0]);
  const [customDuration, setCustomDuration] = useState('4 Months');
  const [minMonthlyBudget, setMinMonthlyBudget] = useState('1000');
  const [maxMonthlyBudget, setMaxMonthlyBudget] = useState('2500');

  // Step 2: Giveaway Campaign fields
  const [giveawayRule, setGiveawayRule] = useState(GIVEAWAY_RULES[0].id);
  const [giveawayPrizeType, setGiveawayPrizeType] = useState(BARTER_OFFERING_OPTIONS[0]);
  const [giveawayOtherPrize, setGiveawayOtherPrize] = useState('');
  const [giveawayPrizeDescription, setGiveawayPrizeDescription] = useState('');

  // Step 2: Preferences & Currency
  const [country, setCountry] = useState('United States');
  const [currency, setCurrency] = useState<CurrencyInfo>(COUNTRY_CURRENCIES['United States']);
  const [state, setState] = useState('All States');
  const [gender, setGender] = useState('Any');
  const [ageRanges, setAgeRanges] = useState<string[]>(['18-24', '25-34']);
  const [languages, setLanguages] = useState<string[]>(['English']);
  const [customRequirements, setCustomRequirements] = useState('');

  const DRAFT_KEY = 'collabiko_campaign_form_draft';

  // Restore draft if creating a new campaign and returning from session expiration
  useEffect(() => {
    if (editCampaignId) return;
    try {
      const saved = sessionStorage.getItem(DRAFT_KEY);
      if (!saved) return;
      const data = JSON.parse(saved);
      if (data.title) setTitle(data.title);
      if (data.description) setDescription(data.description);
      if (data.campaignType) setCampaignType(data.campaignType);
      if (data.campaignGoal) setCampaignGoal(data.campaignGoal);
      if (data.niche) setNiche(data.niche);
      if (data.startDate) setStartDate(data.startDate);
      if (data.endDate) setEndDate(data.endDate);
      if (data.selectedPlatforms) setSelectedPlatforms(data.selectedPlatforms);
      if (data.deliverablesCart) setDeliverablesCart(data.deliverablesCart);
      if (data.influencersNeeded) setInfluencersNeeded(data.influencersNeeded);
      if (data.minBudget) setMinBudget(data.minBudget);
      if (data.maxBudget) setMaxBudget(data.maxBudget);
      if (data.country) setCountry(data.country);
      if (data.state) setState(data.state);
      if (data.currentStep) setCurrentStep(data.currentStep);
    } catch {
      /* ignore */
    }
  }, [editCampaignId]);

  // Auto-save draft on changes (when creating new campaign)
  useEffect(() => {
    if (editCampaignId) return;
    if (!title && !description && currentStep === 1) return;
    try {
      const draft = {
        title,
        description,
        campaignType,
        campaignGoal,
        niche,
        startDate,
        endDate,
        selectedPlatforms,
        deliverablesCart,
        influencersNeeded,
        minBudget,
        maxBudget,
        country,
        state,
        currentStep,
      };
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* ignore */
    }
  }, [
    editCampaignId,
    title,
    description,
    campaignType,
    campaignGoal,
    niche,
    startDate,
    endDate,
    selectedPlatforms,
    deliverablesCart,
    influencersNeeded,
    minBudget,
    maxBudget,
    country,
    state,
    currentStep,
  ]);

  // Pre-populate data if editing existing campaign
  useEffect(() => {
    if (!editCampaignId) return;
    setLoadingInitial(true);
    setLoadError(null);
    getCampaign(editCampaignId)
      .then((c) => {
        if (!c) {
          setLoadError('Campaign not found.');
          return;
        }
        setTitle(c.title || '');
        setDescription(c.description || '');
        if (c.niche) setNiche(c.niche);
        if (c.startDate) setStartDate(String(c.startDate).slice(0, 10));
        if (c.endDate) setEndDate(String(c.endDate).slice(0, 10));
        if (c.platforms && c.platforms.length > 0) {
          setSelectedPlatforms(c.platforms.map((p) => p.platform));
        }
        if (c.deliverables && c.deliverables.length > 0) {
          const parsedCart: DeliverableCartItem[] = c.deliverables.map((d) => {
            const match = d.description.match(/^(\d+)x\s*(.*)$/);
            if (match) {
              return { quantity: parseInt(match[1], 10) || 1, type: match[2] };
            }
            return { quantity: 1, type: d.description };
          });
          setDeliverablesCart(parsedCart);
        }
        if (c.location) {
          const locParts = c.location.split(',').map((s) => s.trim());
          const cCountry = locParts[0];
          if (cCountry) {
            setCountry(cCountry);
            if (COUNTRY_CURRENCIES[cCountry]) setCurrency(COUNTRY_CURRENCIES[cCountry]);
          }
          if (locParts[1]) {
            setState(locParts[1]);
          }
        }
        if (c.budget) {
          const isNeg = c.budget.includes('(Negotiable)');
          setIsNegotiable(isNeg);
          const numbers = c.budget.match(/\d[\d,]*/g);
          if (numbers && numbers.length >= 2) {
            setMinBudget(numbers[0].replace(/,/g, ''));
            setMaxBudget(numbers[1].replace(/,/g, ''));
          } else if (numbers && numbers.length === 1) {
            setMinBudget(numbers[0].replace(/,/g, ''));
            setMaxBudget(numbers[0].replace(/,/g, ''));
          }
        }
        if (c.targetAudience) {
          const parts = c.targetAudience.split('•').map((p) => p.trim());
          for (const part of parts) {
            if (part.startsWith('Gender: ')) {
              setGender(part.replace('Gender: ', '').trim());
            } else if (part.startsWith('Age: ')) {
              const ages = part.replace('Age: ', '').split(',').map((a) => a.trim());
              setAgeRanges(ages);
            } else if (part.startsWith('Language: ')) {
              const langs = part.replace('Language: ', '').split(',').map((l) => l.trim());
              setLanguages(langs);
            }
          }
        }
        if (c.requirements) {
          const lines = c.requirements.split('\n');
          for (const line of lines) {
            if (line.startsWith('Campaign Type: ')) {
              const t = line.replace('Campaign Type: ', '').trim() as CampaignTypeId;
              if (CAMPAIGN_TYPES.some((ct) => ct.id === t)) setCampaignType(t);
            } else if (line.startsWith('Campaign Goal: ')) {
              const g = line.replace('Campaign Goal: ', '').trim();
              if (CAMPAIGN_GOALS.includes(g)) setCampaignGoal(g);
            } else if (line.startsWith('Brand Guidelines: ')) {
              setCustomRequirements(line.replace('Brand Guidelines: ', '').trim());
            } else if (line.startsWith('Offering Details: ')) {
              setBarterDescription(line.replace('Offering Details: ', '').trim());
            } else if (line.startsWith('Promoting: ')) {
              setPromotedProduct(line.replace('Promoting: ', '').trim());
            } else if (line.startsWith('Commission: ')) {
              const commMatch = line.match(/Commission:\s*(.*?)\s*\((.*?)\)/);
              if (commMatch) {
                setCommissionValue(commMatch[1]);
                if (COMMISSION_TYPES.includes(commMatch[2])) setCommissionType(commMatch[2]);
              }
            } else if (line.startsWith('Tracking Method: ')) {
              const method = line.replace('Tracking Method: ', '').trim();
              if (TRACKING_METHODS.includes(method)) setTrackingMethod(method);
            } else if (line.startsWith('Influencers Needed: ')) {
              const numMatch = line.match(/\d+/);
              if (numMatch) setInfluencersNeeded(parseInt(numMatch[0], 10));
            }
          }
        }
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load campaign data');
      })
      .finally(() => {
        setLoadingInitial(false);
      });
  }, [editCampaignId]);

  // Handle Country & auto-select currency
  const handleCountryChange = (newCountry: string) => {
    setCountry(newCountry);
    const states = COUNTRIES_DATA[newCountry] || ['All States / Regions'];
    setState(states[0] || 'All States / Regions');
    if (COUNTRY_CURRENCIES[newCountry]) {
      setCurrency(COUNTRY_CURRENCIES[newCountry]);
    }
  };

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Platform toggle helper
  const handlePlatformToggle = (platform: string) => {
    const isSelected = selectedPlatforms.some((p) => p.toLowerCase() === platform.toLowerCase());
    if (isSelected) {
      if (selectedPlatforms.length > 1) {
        setSelectedPlatforms(selectedPlatforms.filter((p) => p.toLowerCase() !== platform.toLowerCase()));
      }
    } else {
      setSelectedPlatforms([...selectedPlatforms, platform]);
    }
  };

  // Deliverables Cart actions
  const handleAddDeliverable = (type: string) => {
    if (!type) return;
    const existingIndex = deliverablesCart.findIndex((d) => d.type === type);
    if (existingIndex > -1) {
      const updated = [...deliverablesCart];
      updated[existingIndex].quantity += 1;
      setDeliverablesCart(updated);
    } else {
      setDeliverablesCart([...deliverablesCart, { type, quantity: 1 }]);
    }
  };

  const handleUpdateDeliverableQty = (type: string, delta: number) => {
    setDeliverablesCart(
      deliverablesCart
        .map((item) => {
          if (item.type === type) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as DeliverableCartItem[]
    );
  };

  const handleRemoveDeliverable = (type: string) => {
    setDeliverablesCart(deliverablesCart.filter((item) => item.type !== type));
  };

  // Preference toggles
  const handleToggleAge = (age: string) => {
    setAgeRanges((prev) =>
      prev.includes(age) ? prev.filter((a) => a !== age) : [...prev, age]
    );
  };

  const handleToggleLanguage = (lang: string) => {
    setLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  };

  // Validation helpers
  const validateStep1 = (): boolean => {
    const errs: string[] = [];
    if (!title.trim()) errs.push('Please enter a campaign title.');
    if (!startDate) errs.push('Please select a start date.');
    if (!endDate) errs.push('Please select an end date.');
    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      errs.push('End date cannot be earlier than start date.');
    }
    setValidationErrors(errs);
    return errs.length === 0;
  };

  const validateStep2 = (): boolean => {
    const errs: string[] = [];
    if (selectedPlatforms.length === 0) errs.push('Please select at least one platform.');
    if (deliverablesCart.length === 0) errs.push('Please add at least one content deliverable.');
    if (!influencersNeeded || influencersNeeded < 1) errs.push('Please specify how many influencers you need.');

    if (campaignType === 'Paid Collaboration') {
      if (!minBudget || Number(minBudget) < 0) errs.push('Please enter a valid minimum budget.');
      if (!maxBudget || Number(maxBudget) <= 0) errs.push('Please enter a valid maximum budget.');
    } else if (campaignType === 'Barter Collaboration') {
      if (barterOfferingType === 'Other' && !otherOffering.trim()) {
        errs.push('Please specify what other offering you are providing.');
      }
    } else if (campaignType === 'Affiliate Partnership') {
      if (!promotedProduct.trim()) errs.push('Please specify what product or service creators are promoting.');
      if (!commissionValue.trim()) errs.push('Please enter the commission value.');
    } else if (campaignType === 'Long Term Ambassador') {
      if (!minMonthlyBudget || Number(minMonthlyBudget) < 0) errs.push('Please enter a valid minimum monthly payment.');
      if (!maxMonthlyBudget || Number(maxMonthlyBudget) <= 0) errs.push('Please enter a valid maximum monthly payment.');
    } else if (campaignType === 'Giveaway Campaign') {
      const isPaid = GIVEAWAY_RULES.find((r) => r.id === giveawayRule)?.isPaid;
      if (isPaid && (!minBudget || !maxBudget)) {
        errs.push('Please specify the budget range for this paid giveaway campaign.');
      }
      if (giveawayPrizeType === 'Other' && !giveawayOtherPrize.trim()) {
        errs.push('Please specify the giveaway prize offering.');
      }
    }

    setValidationErrors(errs);
    return errs.length === 0;
  };

  const handleNext = () => {
    setSubmitError(null);
    if (currentStep === 1) {
      if (validateStep1()) setCurrentStep(2);
    } else if (currentStep === 2) {
      if (validateStep2()) setCurrentStep(3);
    }
  };

  const handleBack = () => {
    setValidationErrors([]);
    setSubmitError(null);
    if (currentStep === 3) setCurrentStep(2);
    else if (currentStep === 2) setCurrentStep(1);
    else {
      window.history.back();
    }
  };

  // Submission handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep1() || !validateStep2()) return;

    setSubmitError(null);
    setSubmitting(true);

    try {
      // Build budget string based on type
      let finalBudget = `${currency.symbol}0`;
      if (campaignType === 'Paid Collaboration') {
        finalBudget = `${currency.symbol}${minBudget} - ${currency.symbol}${maxBudget}${isNegotiable ? ' (Negotiable)' : ''}`;
      } else if (campaignType === 'Barter Collaboration') {
        const off = barterOfferingType === 'Other' ? otherOffering || 'Custom Barter' : barterOfferingType;
        finalBudget = `Barter: ${off}`;
      } else if (campaignType === 'Affiliate Partnership') {
        finalBudget = `${commissionValue} (${commissionType})`;
      } else if (campaignType === 'Long Term Ambassador') {
        const dur = ambassadorDuration === 'Custom' ? customDuration : ambassadorDuration;
        finalBudget = `${currency.symbol}${minMonthlyBudget} - ${currency.symbol}${maxMonthlyBudget}/mo (${dur})`;
      } else if (campaignType === 'Giveaway Campaign') {
        const prize = giveawayPrizeType === 'Other' ? giveawayOtherPrize || 'Prize' : giveawayPrizeType;
        const isPaid = GIVEAWAY_RULES.find((r) => r.id === giveawayRule)?.isPaid;
        if (isPaid) {
          finalBudget = `${currency.symbol}${minBudget} - ${currency.symbol}${maxBudget} + ${prize}`;
        } else {
          finalBudget = `Giveaway Prize: ${prize}`;
        }
      }

      // Format deliverables
      const deliverablesList = deliverablesCart.map((item) => `${item.quantity}x ${item.type}`);
      if (deliverablesList.length === 0) {
        deliverablesList.push('1x Sponsored Content');
      }

      // Format target audience string
      const audienceParts: string[] = [];
      if (country) {
        audienceParts.push(`Location: ${country}${state && !state.startsWith('All') && state !== 'Any State / Global' ? ` (${state})` : ''}`);
      }
      audienceParts.push(`Currency: ${currency.code} (${currency.symbol})`);
      if (gender && gender !== 'Any') {
        audienceParts.push(`Gender: ${gender}`);
      }
      if (ageRanges.length > 0) {
        audienceParts.push(`Age: ${ageRanges.join(', ')}`);
      }
      if (languages.length > 0) {
        audienceParts.push(`Language: ${languages.join(', ')}`);
      }
      const targetAudienceStr = audienceParts.join(' • ') || 'Open to all demographics';

      // Format requirements
      const reqParts: string[] = [];
      reqParts.push(`Campaign Type: ${campaignType}`);
      reqParts.push(`Campaign Goal: ${campaignGoal}`);
      reqParts.push(`Influencers Needed: ${influencersNeeded} creator${influencersNeeded > 1 ? 's' : ''}`);

      if (campaignType === 'Barter Collaboration') {
        reqParts.push(`Offering Details: ${barterDescription}`);
      } else if (campaignType === 'Affiliate Partnership') {
        reqParts.push(`Promoting: ${promotedProduct}`);
        reqParts.push(`Commission: ${commissionValue} (${commissionType})`);
        reqParts.push(`Tracking Method: ${trackingMethod}`);
      } else if (campaignType === 'Long Term Ambassador') {
        const dur = ambassadorDuration === 'Custom' ? customDuration : ambassadorDuration;
        reqParts.push(`Partnership Duration: ${dur}`);
        reqParts.push(`Monthly Structure: ${currency.symbol}${minMonthlyBudget} - ${currency.symbol}${maxMonthlyBudget}/month (${currency.code})`);
      } else if (campaignType === 'Giveaway Campaign') {
        reqParts.push(`Giveaway Rule: ${giveawayRule}`);
        if (giveawayPrizeDescription) {
          reqParts.push(`Prize Details: ${giveawayPrizeDescription}`);
        }
      }

      if (customRequirements.trim()) {
        reqParts.push(`Brand Guidelines: ${customRequirements.trim()}`);
      }

      const primaryContentType = deliverablesCart[0]?.type || 'Content Creation';

      const campaignPayload = {
        title: title.trim(),
        description: description.trim() || title.trim(),
        niche: niche || 'General',
        platforms: selectedPlatforms,
        contentType: primaryContentType,
        startDate,
        endDate,
        budget: finalBudget,
        targetAudience: targetAudienceStr,
        requirements: reqParts.join('\n'),
        deliverables: deliverablesList,
        location: country ? `${country}${state && !state.startsWith('All') && state !== 'Any State / Global' ? `, ${state}` : ''}` : 'Global'
      };

      if (isEditing && editCampaignId) {
        await updateCampaign(editCampaignId, campaignPayload);
      } else {
        await createCampaign(campaignPayload);
      }

      // Clear draft & redirect to brand home
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore */
      }
      window.history.pushState({}, '', '/brand-home');
      window.dispatchEvent(new PopStateEvent('popstate'));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : isEditing
          ? 'Failed to update campaign. Please try again.'
          : 'Failed to create campaign. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="min-h-screen bg-[rgb(var(--color-background-primary))]">
        <DashboardHeader userType="brand" theme={theme} toggleTheme={toggleTheme} showBackButton={true} />
        <main className="pt-28 pb-16 flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
          <div className="w-12 h-12 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin mb-4" />
          <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))] mb-1">Loading Campaign Details</h2>
          <p className="text-sm text-[rgb(var(--color-text-secondary))]">Fetching campaign data for editing...</p>
        </main>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[rgb(var(--color-background-primary))]">
        <DashboardHeader userType="brand" theme={theme} toggleTheme={toggleTheme} showBackButton={true} />
        <main className="pt-28 pb-16 flex flex-col items-center justify-center min-h-[60vh] text-center px-4 max-w-md mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500 mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-[rgb(var(--color-text-primary))] mb-2">Campaign Error</h2>
          <p className="text-sm text-[rgb(var(--color-text-secondary))] mb-6">{loadError}</p>
          <a
            href="/brand-home"
            className="px-6 py-3 rounded-xl gradient-primary text-white font-semibold shadow-md hover:shadow-primary-glow transition-all"
          >
            Back to Brand Home
          </a>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[rgb(var(--color-background-primary))]">
      {/* Header */}
      <DashboardHeader userType="brand" theme={theme} toggleTheme={toggleTheme} showBackButton={true} />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-8">
        {/* Page Header */}
        <BrandPageHeader
          title={isEditing ? 'Edit Campaign' : 'Create Campaign'}
          subtitle={isEditing ? 'Update campaign details and deliverables' : 'Create and launch a new influencer campaign'}
          activeTab="campaign"
          campaignLabel={isEditing ? 'Edit Campaign' : 'Create Campaign'}
        />

          {/* Stepper Progress Bar */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mb-10"
          >
            <div className="glass rounded-2xl p-5 sm:p-6 border border-[rgb(var(--color-border-light))] shadow-sm">
              <div className="max-w-2xl mx-auto">
                {/* Indicator Icons & Centered Connecting Lines Row */}
                <div className="flex items-center justify-between">
                  
                  {/* Step 1 Button */}
                  <button
                    type="button"
                    onClick={() => currentStep > 1 && setCurrentStep(1)}
                    className={`flex-shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center font-bold text-sm sm:text-base transition-all duration-200 shadow-sm focus:outline-none ${
                      currentStep === 1
                        ? 'gradient-primary text-white ring-4 ring-blue-500/20 shadow-primary-glow cursor-pointer'
                        : currentStep > 1
                        ? 'bg-emerald-500 text-white cursor-pointer hover:bg-emerald-600'
                        : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-tertiary))] border border-[rgb(var(--color-border-medium))] cursor-not-allowed'
                    }`}
                  >
                    {currentStep > 1 ? <Check className="w-5 h-5 stroke-[2.5]" /> : '1'}
                  </button>

                  {/* Line 1 -> 2 */}
                  <div className="flex-1 mx-3 sm:mx-6 h-[2px] rounded-full bg-[rgb(var(--color-border-medium))] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        currentStep >= 2 ? 'gradient-primary w-full' : 'w-0'
                      }`}
                    />
                  </div>

                  {/* Step 2 Button */}
                  <button
                    type="button"
                    onClick={() => {
                      if (currentStep === 3) setCurrentStep(2);
                      else if (currentStep === 1 && validateStep1()) setCurrentStep(2);
                    }}
                    className={`flex-shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center font-bold text-sm sm:text-base transition-all duration-200 shadow-sm focus:outline-none ${
                      currentStep === 2
                        ? 'gradient-primary text-white ring-4 ring-blue-500/20 shadow-primary-glow cursor-pointer'
                        : currentStep > 2
                        ? 'bg-emerald-500 text-white cursor-pointer hover:bg-emerald-600'
                        : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-tertiary))] border border-[rgb(var(--color-border-medium))] cursor-not-allowed'
                    }`}
                  >
                    {currentStep > 2 ? <Check className="w-5 h-5 stroke-[2.5]" /> : '2'}
                  </button>

                  {/* Line 2 -> 3 */}
                  <div className="flex-1 mx-3 sm:mx-6 h-[2px] rounded-full bg-[rgb(var(--color-border-medium))] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        currentStep >= 3 ? 'gradient-primary w-full' : 'w-0'
                      }`}
                    />
                  </div>

                  {/* Step 3 Button */}
                  <button
                    type="button"
                    onClick={() => {
                      if (currentStep === 2 && validateStep2()) setCurrentStep(3);
                    }}
                    className={`flex-shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center font-bold text-sm sm:text-base transition-all duration-200 shadow-sm focus:outline-none ${
                      currentStep === 3
                        ? 'gradient-primary text-white ring-4 ring-blue-500/20 shadow-primary-glow cursor-pointer'
                        : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-tertiary))] border border-[rgb(var(--color-border-medium))] cursor-not-allowed'
                    }`}
                  >
                    3
                  </button>

                </div>

                {/* Labels Row */}
                <div className="flex items-center justify-between mt-3 px-0.5">
                  <button
                    type="button"
                    onClick={() => currentStep > 1 && setCurrentStep(1)}
                    className={`text-xs sm:text-sm font-semibold transition-colors text-left focus:outline-none ${
                      currentStep === 1
                        ? 'text-[rgb(var(--color-primary))] font-bold'
                        : 'text-[rgb(var(--color-text-secondary))]'
                    }`}
                  >
                    Campaign Essentials
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (currentStep === 3) setCurrentStep(2);
                      else if (currentStep === 1 && validateStep1()) setCurrentStep(2);
                    }}
                    className={`text-xs sm:text-sm font-semibold transition-colors text-center focus:outline-none ${
                      currentStep === 2
                        ? 'text-[rgb(var(--color-primary))] font-bold'
                        : 'text-[rgb(var(--color-text-secondary))]'
                    }`}
                  >
                    Collaboration Details
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (currentStep === 2 && validateStep2()) setCurrentStep(3);
                    }}
                    className={`text-xs sm:text-sm font-semibold transition-colors text-right focus:outline-none ${
                      currentStep === 3
                        ? 'text-[rgb(var(--color-primary))] font-bold'
                        : 'text-[rgb(var(--color-text-secondary))]'
                    }`}
                  >
                    {isEditing ? 'Review & Save' : 'Review & Launch'}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Validation & Submit Error Modal Popup */}
          <AnimatePresence>
            {(validationErrors.length > 0 || submitError) && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                {/* Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => {
                    setValidationErrors([]);
                    setSubmitError(null);
                  }}
                  className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                />

                {/* Popup Dialog Card */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.92, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92, y: 20 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                  className="relative w-full max-w-md glass rounded-3xl p-6 sm:p-7 border border-red-500/20 shadow-2xl z-10 space-y-5 bg-[rgb(var(--color-surface))] dark:bg-[rgb(var(--color-surface))]"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 flex-shrink-0 shadow-sm">
                        <AlertCircle className="w-6 h-6 stroke-[2.2]" />
                      </div>
                      <div>
                        <h3 className="text-lg sm:text-xl font-bold text-[rgb(var(--color-text-primary))]">
                          {submitError ? 'Submission Error' : 'Required Fields Missing'}
                        </h3>
                        <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                          {submitError ? 'Please resolve the issue below' : 'Please complete the following before proceeding:'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setValidationErrors([]);
                        setSubmitError(null);
                      }}
                      className="w-8 h-8 rounded-full bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-primary))] hover:bg-[rgb(var(--color-background-tertiary))] transition-all flex items-center justify-center -mr-1 -mt-1 focus:outline-none"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Error list / Message content */}
                  <div>
                    {submitError ? (
                      <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-300 text-sm font-medium">
                        {submitError}
                      </div>
                    ) : (
                      <div className="p-4 rounded-2xl bg-red-500/5 dark:bg-red-500/10 border border-red-500/15 space-y-2.5 max-h-60 overflow-y-auto">
                        {validationErrors.map((err, idx) => (
                          <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0 mt-1.5" />
                            <span className="font-medium leading-tight">{err}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Action Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setValidationErrors([]);
                      setSubmitError(null);
                    }}
                    className="w-full py-3.5 px-6 rounded-xl gradient-primary text-white font-bold hover:shadow-primary-glow-hover transition-all text-sm sm:text-base shadow-md focus:outline-none"
                  >
                    Got it, let me complete it
                  </button>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Form Container */}
          <form onSubmit={handleSubmit} className="space-y-8">
            
            {/* ========================================================
                STEP 1: CAMPAIGN ESSENTIALS
                ======================================================== */}
            {currentStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-8"
              >
                {/* Header info */}
                <div>
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[rgb(var(--color-text-primary))] mb-2">
                    {isEditing ? 'Edit Campaign: Essentials' : 'Step 1: Campaign Essentials'}
                  </h1>
                  <p className="text-base sm:text-lg text-[rgb(var(--color-text-secondary))]">
                    {isEditing ? 'Update your campaign format, goals, and collaboration timeline.' : 'Select your campaign format, define your goals, and give your collaboration a compelling title.'}
                  </p>
                </div>

                {/* Campaign Title & Goal */}
                <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-primary-glow">
                      <Target className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))]">
                        General Information
                      </h2>
                      <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                        Basic identification of your campaign
                      </p>
                    </div>
                  </div>

                  {/* Campaign Title */}
                  <div>
                    <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                      Campaign Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Summer Fashion Collection Launch 2026"
                      className="w-full px-4 py-3.5 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] placeholder:text-[rgb(var(--color-text-tertiary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))] transition-all text-base"
                    />
                  </div>

                  {/* Campaign Goal */}
                  <div>
                    <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                      Campaign Goal <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={campaignGoal}
                      onChange={(e) => setCampaignGoal(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))] transition-all text-base"
                    >
                      {CAMPAIGN_GOALS.map((goal) => (
                        <option key={goal} value={goal}>
                          {goal}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Campaign Type Card Selector */}
                <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-primary-glow">
                      <Layers className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))]">
                        Select Campaign Type <span className="text-red-500">*</span>
                      </h2>
                      <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                        The next step will automatically customize to match your selected collaboration model.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {CAMPAIGN_TYPES.map((type) => {
                      const IconComponent = type.icon;
                      const isSelected = campaignType === type.id;
                      return (
                        <motion.button
                          key={type.id}
                          type="button"
                          onClick={() => setCampaignType(type.id)}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className={`p-5 rounded-2xl border text-left transition-all relative flex flex-col justify-between h-full ${
                            isSelected
                              ? 'bg-[rgb(var(--color-background-secondary))] border-[rgb(var(--color-primary))] ring-2 ring-[rgb(var(--color-primary))] shadow-md'
                              : 'bg-[rgb(var(--color-background-secondary))] border-[rgb(var(--color-border-medium))] hover:border-[rgb(var(--color-primary))] opacity-85 hover:opacity-100'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-3">
                              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${type.color} flex items-center justify-center text-white shadow-sm`}>
                                <IconComponent className="w-5 h-5" />
                              </div>
                              <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                                isSelected ? 'bg-[rgb(var(--color-primary))] border-[rgb(var(--color-primary))] text-white' : 'border-[rgb(var(--color-border-strong))]'
                              }`}>
                                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                              </div>
                            </div>
                            <h3 className="text-base font-bold text-[rgb(var(--color-text-primary))] mb-1">
                              {type.title}
                            </h3>
                            <p className="text-xs text-[rgb(var(--color-text-secondary))] leading-relaxed mb-3">
                              {type.description}
                            </p>
                          </div>
                          <span className="inline-block px-2.5 py-1 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-[10px] font-semibold text-[rgb(var(--color-text-secondary))] w-fit">
                            {type.badge}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Campaign Description & Dates */}
                <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-primary-glow">
                      <FileText className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))]">
                        Campaign Brief & Timeline
                      </h2>
                      <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                        Provide a clear description of what this collaboration entails.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                      Campaign Description <span className="text-xs font-normal text-[rgb(var(--color-text-tertiary))] ml-1">(Optional)</span>
                    </label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={5}
                      placeholder="Explain what your brand does, what this campaign is promoting, what type of content creators should produce, and key messaging..."
                      className="w-full px-4 py-3.5 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] placeholder:text-[rgb(var(--color-text-tertiary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))] transition-all text-base resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Campaign Start Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))] transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Campaign End Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))] transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* Step 1 Actions */}
                <div className="flex justify-end gap-4 pt-4">
                  <motion.button
                    type="button"
                    onClick={handleNext}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="px-8 py-4 rounded-xl gradient-primary text-white font-bold hover:shadow-primary-glow-hover transition-all flex items-center gap-2 text-base shadow-md"
                  >
                    <span>Next: Configure {campaignType}</span>
                    <ArrowRight className="w-5 h-5" />
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* ========================================================
                STEP 2: DYNAMIC COLLABORATION SPECIFICS
                ======================================================== */}
            {currentStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-8"
              >
                {/* Header info with Campaign Type Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-[rgb(var(--color-primary))] border border-blue-500/20">
                        {campaignType}
                      </span>
                      <span className="text-xs text-[rgb(var(--color-text-tertiary))]">• Step 2 of 3</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[rgb(var(--color-text-primary))]">
                      Collaboration Details
                    </h1>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="text-xs font-semibold text-[rgb(var(--color-primary))] hover:underline flex items-center gap-1 self-start sm:self-auto"
                  >
                    Change Campaign Type
                  </button>
                </div>

                {/* 1. Niche & Target Platforms */}
                <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-primary-glow">
                      <Globe className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))]">
                        Niche & Platforms
                      </h2>
                      <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                        Select the industry and target social platforms for this campaign
                      </p>
                    </div>
                  </div>

                  {/* Niche */}
                  <div>
                    <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                      Campaign Niche / Category <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={niche}
                      onChange={(e) => setNiche(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))] transition-all text-base"
                    >
                      {NICHES.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>

                    {/* Platforms with logos */}
                  <div>
                    <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-3">
                      Target Platforms <span className="text-red-500">*</span>
                      <span className="text-xs font-normal text-[rgb(var(--color-text-tertiary))] ml-2">
                        (Select one or multiple)
                      </span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                      {SOCIAL_PLATFORMS.map((platform) => {
                        const isSelected = selectedPlatforms.some(
                          (p) => p.toLowerCase() === platform.name.toLowerCase() || p.toLowerCase() === platform.id.toLowerCase()
                        );
                        return (
                          <motion.button
                            key={platform.id}
                            type="button"
                            onClick={() => handlePlatformToggle(platform.name)}
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            className={`p-3.5 rounded-xl font-medium transition-all flex flex-col items-center gap-2.5 ${
                              isSelected
                                ? 'gradient-primary text-white shadow-primary-glow'
                                : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-medium))] hover:border-[rgb(var(--color-primary))]'
                            }`}
                          >
                            <PlatformIcon name={platform.name} className={`w-6 h-6 ${isSelected ? 'text-white' : 'text-[rgb(var(--color-text-secondary))]'}`} />
                            <span className="text-xs font-bold text-center truncate w-full">{platform.name}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 2. Cart-Style Deliverables (Contents) */}
                <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-primary-glow">
                        <ShoppingBag className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))]">
                          Content Deliverables (Contents) <span className="text-red-500">*</span>
                        </h2>
                        <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                          Add content types like adding products to a cart and adjust quantities with <span className="font-bold">+</span> / <span className="font-bold">-</span>
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-blue-500/10 text-[rgb(var(--color-primary))] text-xs font-bold border border-blue-500/20">
                      {deliverablesCart.reduce((sum, item) => sum + item.quantity, 0)} Items Added
                    </span>
                  </div>

                  {/* Add Content Dropdown */}
                  <div>
                    <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                      Select Content to Add to Deliverables Cart
                    </label>
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          handleAddDeliverable(e.target.value);
                          e.target.value = "";
                        }
                      }}
                      className="w-full px-4 py-3.5 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))] transition-all text-base"
                    >
                      <option value="" disabled>
                        + Choose a content type to add (e.g. Reel, Story, YouTube Video...)
                      </option>
                      {AVAILABLE_CONTENT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          + {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Cart Display List */}
                  <div className="space-y-3">
                    <div className="text-xs font-semibold text-[rgb(var(--color-text-secondary))] uppercase tracking-wider">
                      Selected Content in Cart:
                    </div>
                    {deliverablesCart.length === 0 ? (
                      <div className="p-6 rounded-xl border-2 border-dashed border-[rgb(var(--color-border-medium))] text-center text-sm text-[rgb(var(--color-text-tertiary))]">
                        No deliverables added yet. Select a content type from the dropdown above.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {deliverablesCart.map((item) => (
                          <motion.div
                            key={item.type}
                            layout
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="p-3.5 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] flex items-center justify-between gap-3 shadow-sm"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-[rgb(var(--color-primary))] flex items-center justify-center font-bold text-xs flex-shrink-0">
                                {item.quantity}x
                              </div>
                              <span className="font-semibold text-sm text-[rgb(var(--color-text-primary))] truncate">
                                {item.type}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              <button
                                type="button"
                                onClick={() => handleUpdateDeliverableQty(item.type, -1)}
                                className="w-8 h-8 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] hover:bg-gray-100 dark:hover:bg-gray-800 transition-all flex items-center justify-center"
                                title="Decrease quantity"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-7 text-center font-bold text-sm text-[rgb(var(--color-text-primary))]">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleUpdateDeliverableQty(item.type, 1)}
                                className="w-8 h-8 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] hover:bg-gray-100 dark:hover:bg-gray-800 transition-all flex items-center justify-center"
                                title="Increase quantity"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveDeliverable(item.type)}
                                className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-all flex items-center justify-center ml-1"
                                title="Remove deliverable"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Number of Influencers Needed */}
                <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-4 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-primary-glow">
                      <Users className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))]">
                        Number of Influencers Needed <span className="text-red-500">*</span>
                      </h2>
                      <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                        Specify how many creators you want to collaborate with for this campaign
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                    <div className="relative w-full sm:w-48">
                      <input
                        type="number"
                        min="1"
                        max="1000"
                        value={influencersNeeded}
                        onChange={(e) => setInfluencersNeeded(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))] text-base font-bold"
                      />
                    </div>

                    {/* Quick Select Buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-[rgb(var(--color-text-tertiary))] font-medium mr-1">
                        Quick Select:
                      </span>
                      {[1, 3, 5, 10, 20, 50].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setInfluencersNeeded(num)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                            influencersNeeded === num
                              ? 'gradient-primary text-white shadow-primary-glow'
                              : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] border border-[rgb(var(--color-border-medium))] hover:border-[rgb(var(--color-primary))]'
                          }`}
                        >
                          {num} {num === 1 ? 'Creator' : 'Creators'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 4. Target Audience & Creator Preferences (With Auto Currency) */}
                <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-primary-glow">
                        <MapPin className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))]">
                          Target Audience & Creator Preferences
                        </h2>
                        <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                          Location, currency, and demographic filters for ideal creators and their followers
                        </p>
                      </div>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/10 text-[rgb(var(--color-primary))] font-semibold border border-blue-500/20">
                      Step 4 of 5
                    </span>
                  </div>

                  {/* Country, State, and Currency in 3 columns */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Country */}
                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Target Country <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={country}
                        onChange={(e) => handleCountryChange(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] font-medium focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                      >
                        <optgroup label="Popular / Global">
                          {POPULAR_COUNTRIES.map((c) => (
                            <option key={`pop-${c}`} value={c}>
                              {c}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="All Countries (A–Z)">
                          {ALL_COUNTRIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </div>

                    {/* State / Region */}
                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Preferred State / Region
                      </label>
                      <select
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] font-medium focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                      >
                        {(COUNTRIES_DATA[country] || ['All States / Regions']).map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Campaign Currency */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))]">
                          Campaign Currency <span className="text-red-500">*</span>
                        </label>
                        <span className="text-[10px] font-bold text-[rgb(var(--color-primary))] bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
                          Auto-selected
                        </span>
                      </div>
                      <select
                        value={currency.code}
                        onChange={(e) => {
                          const matched = SUPPORTED_CURRENCIES.find((c) => c.code === e.target.value);
                          if (matched) setCurrency(matched);
                        }}
                        className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] font-bold focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                      >
                        {SUPPORTED_CURRENCIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label} - {c.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Informational Callout */}
                  <div className="p-3.5 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-light))] text-xs sm:text-sm text-[rgb(var(--color-text-secondary))] flex items-center gap-2.5">
                    <Globe className="w-4 h-4 flex-shrink-0 text-[rgb(var(--color-primary))]" />
                    <span>
                      Targeting <strong className="text-[rgb(var(--color-text-primary))]">{country}</strong> with payouts in <strong className="text-[rgb(var(--color-text-primary))]">{currency.code} ({currency.symbol})</strong>. Budget inputs below are configured in {currency.code}.
                    </span>
                  </div>

                  {/* Gender & Age Range */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {/* Preferred Gender */}
                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Preferred Audience Gender
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {GENDER_OPTIONS.map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setGender(g)}
                            className={`py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                              gender === g
                                ? 'gradient-primary text-white shadow-primary-glow'
                                : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] border border-[rgb(var(--color-border-medium))] hover:border-[rgb(var(--color-primary))]'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Preferred Audience Age */}
                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Preferred Audience Age
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {AGE_OPTIONS.map((age) => {
                          const isSelected = ageRanges.includes(age);
                          return (
                            <button
                              key={age}
                              type="button"
                              onClick={() => handleToggleAge(age)}
                              className={`py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                                isSelected
                                  ? 'gradient-primary text-white shadow-primary-glow'
                                  : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] border border-[rgb(var(--color-border-medium))] hover:border-[rgb(var(--color-primary))]'
                              }`}
                            >
                              {age}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Creator Language */}
                  <div>
                    <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                      Creator Languages
                    </label>
                    <div className="flex flex-wrap gap-2.5">
                      {LANGUAGE_OPTIONS.map((lang) => {
                        const isSelected = languages.includes(lang);
                        return (
                          <button
                            key={lang}
                            type="button"
                            onClick={() => handleToggleLanguage(lang)}
                            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 ${
                              isSelected
                                ? 'gradient-primary text-white shadow-primary-glow'
                                : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] border border-[rgb(var(--color-border-medium))] hover:border-[rgb(var(--color-primary))]'
                            }`}
                          >
                            <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                              isSelected ? 'bg-white text-blue-600 border-white' : 'border-[rgb(var(--color-border-strong))]'
                            }`}>
                              {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </span>
                            {lang}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Additional Requirements */}
                  <div>
                    <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                      Specific Creator Guidelines / Requirements <span className="text-xs font-normal text-[rgb(var(--color-text-tertiary))] ml-1">(Optional)</span>
                    </label>
                    <textarea
                      value={customRequirements}
                      onChange={(e) => setCustomRequirements(e.target.value)}
                      rows={3}
                      placeholder="e.g., Must have high engagement rate (>3%), high-resolution camera, authentic product usage..."
                      className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))] resize-none text-sm"
                    />
                  </div>
                </div>

                {/* 5. DYNAMIC SECTION: Tailored to selected Campaign Type */}

                {/* === A. PAID COLLABORATION === */}
                {campaignType === 'Paid Collaboration' && (
                  <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-6 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-sm font-bold text-base">
                        {currency.symbol}
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))]">
                          Compensation & Budget Range ({currency.code}) <span className="text-red-500">*</span>
                        </h2>
                        <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                          Set the minimum and maximum budget per influencer in {currency.code} ({currency.symbol})
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                          Minimum Budget ({currency.symbol}) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] text-xs font-bold text-[rgb(var(--color-text-secondary))] select-none">
                            {currency.symbol}
                          </span>
                          <input
                            type="number"
                            min="0"
                            value={minBudget}
                            onChange={(e) => setMinBudget(e.target.value)}
                            placeholder={currency.symbol === '₹' ? '15000' : '500'}
                            className="w-full pl-16 pr-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                          Maximum Budget ({currency.symbol}) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] text-xs font-bold text-[rgb(var(--color-text-secondary))] select-none">
                            {currency.symbol}
                          </span>
                          <input
                            type="number"
                            min="0"
                            value={maxBudget}
                            onChange={(e) => setMaxBudget(e.target.value)}
                            placeholder={currency.symbol === '₹' ? '45000' : '1500'}
                            className="w-full pl-16 pr-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Negotiable Checkbox */}
                    <div className="pt-2">
                      <label className="flex items-center gap-3 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isNegotiable}
                          onChange={(e) => setIsNegotiable(e.target.checked)}
                          className="w-5 h-5 rounded-md text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                        />
                        <div>
                          <span className="text-sm font-semibold text-[rgb(var(--color-text-primary))]">
                            Budget is Negotiable
                          </span>
                          <p className="text-xs text-[rgb(var(--color-text-secondary))]">
                            Allow high-tier creators to submit counter-proposals during application
                          </p>
                        </div>
                      </label>
                    </div>
                  </div>
                )}

                {/* === B. BARTER COLLABORATION === */}
                {campaignType === 'Barter Collaboration' && (
                  <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-6 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 flex items-center justify-center text-white shadow-sm">
                        <Gift className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))]">
                          Barter Offering & Compensation Provided <span className="text-red-500">*</span>
                        </h2>
                        <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                          Specify the product, service, experience, or perks creators will receive
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Offering Type Provided <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={barterOfferingType}
                        onChange={(e) => setBarterOfferingType(e.target.value)}
                        className="w-full px-4 py-3.5 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))] text-base"
                      >
                        {BARTER_OFFERING_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    {barterOfferingType === 'Other' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                        <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                          Specify Other Offering <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={otherOffering}
                          onChange={(e) => setOtherOffering(e.target.value)}
                          placeholder="e.g., VIP Concert Pass + Merch Bundle"
                          className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                        />
                      </motion.div>
                    )}

                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Offering Details & Product Description <span className="text-xs font-normal text-[rgb(var(--color-text-tertiary))] ml-1">(Optional)</span>
                      </label>
                      <textarea
                        value={barterDescription}
                        onChange={(e) => setBarterDescription(e.target.value)}
                        rows={4}
                        placeholder={getBarterOfferingPlaceholder(barterOfferingType)}
                        className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))] resize-none"
                      />
                    </div>
                  </div>
                )}

                {/* === C. AFFILIATE PARTNERSHIP === */}
                {campaignType === 'Affiliate Partnership' && (
                  <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-6 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 flex items-center justify-center text-white shadow-sm">
                        <Percent className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))]">
                          Affiliate Commission & Tracking Structure <span className="text-red-500">*</span>
                        </h2>
                        <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                          Define what creators promote and how their performance is tracked & compensated
                        </p>
                      </div>
                    </div>

                    {/* What creators promote */}
                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        What are creators promoting? (Product / Service) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={promotedProduct}
                        onChange={(e) => setPromotedProduct(e.target.value)}
                        placeholder="e.g., Wireless Noise-Cancelling Earbuds Pro"
                        className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {/* Commission Type */}
                      <div>
                        <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                          Commission Type <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={commissionType}
                          onChange={(e) => setCommissionType(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                        >
                          {COMMISSION_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Commission Value */}
                      <div>
                        <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                          Commission Value <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={commissionValue}
                          onChange={(e) => setCommissionValue(e.target.value)}
                          placeholder={`e.g. 10% or ${currency.symbol}15 Per Sale or ${currency.symbol}5 Per Lead`}
                          className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                        />
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs text-[rgb(var(--color-text-tertiary))]">Suggestions:</span>
                          {['10%', `${currency.symbol}15 Per Sale`, `${currency.symbol}5 Per Lead`, '20% Recurring'].map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onClick={() => setCommissionValue(sug)}
                              className="text-xs px-2 py-0.5 rounded-md bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-secondary))] hover:border-[rgb(var(--color-primary))] transition-all"
                            >
                              {sug}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Tracking Method */}
                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Tracking Method <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {TRACKING_METHODS.map((method) => (
                          <button
                            key={method}
                            type="button"
                            onClick={() => setTrackingMethod(method)}
                            className={`p-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                              trackingMethod === method
                                ? 'gradient-primary text-white shadow-primary-glow'
                                : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] border border-[rgb(var(--color-border-medium))] hover:border-[rgb(var(--color-primary))]'
                            }`}
                          >
                            {method}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* === D. LONG TERM AMBASSADOR === */}
                {campaignType === 'Long Term Ambassador' && (
                  <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-6 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-sm font-bold text-lg">
                        <Crown className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))]">
                          Ambassador Duration & Monthly Compensation ({currency.code}) <span className="text-red-500">*</span>
                        </h2>
                        <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                          Set ongoing contract duration and recurring monthly retainer structure in {currency.code}
                        </p>
                      </div>
                    </div>

                    {/* Partnership Duration */}
                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Partnership Duration <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {AMBASSADOR_DURATIONS.map((dur) => (
                          <button
                            key={dur}
                            type="button"
                            onClick={() => setAmbassadorDuration(dur)}
                            className={`p-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                              ambassadorDuration === dur
                                ? 'gradient-primary text-white shadow-primary-glow'
                                : 'bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-secondary))] border border-[rgb(var(--color-border-medium))] hover:border-[rgb(var(--color-primary))]'
                            }`}
                          >
                            {dur}
                          </button>
                        ))}
                      </div>
                    </div>

                    {ambassadorDuration === 'Custom' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                        <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                          Specify Custom Duration
                        </label>
                        <input
                          type="text"
                          value={customDuration}
                          onChange={(e) => setCustomDuration(e.target.value)}
                          placeholder="e.g. 4 Months or 18 Months"
                          className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                        />
                      </motion.div>
                    )}

                    {/* Monthly Info Notice */}
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-200 text-xs sm:text-sm flex items-center gap-2.5">
                      <Info className="w-4 h-4 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                      <span>
                        <strong>Monthly Payment Structure:</strong> Ambassadors receive this compensation on a monthly basis in <strong>{currency.code} ({currency.symbol})</strong> throughout the contract.
                      </span>
                    </div>

                    {/* Monthly Payment Range */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                          Min Monthly Compensation ({currency.symbol} / month) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] text-xs font-bold text-[rgb(var(--color-text-secondary))] select-none">
                            {currency.symbol}
                          </span>
                          <input
                            type="number"
                            min="0"
                            value={minMonthlyBudget}
                            onChange={(e) => setMinMonthlyBudget(e.target.value)}
                            placeholder={currency.symbol === '₹' ? '30000' : '1000'}
                            className="w-full pl-16 pr-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                          Max Monthly Compensation ({currency.symbol} / month) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] text-xs font-bold text-[rgb(var(--color-text-secondary))] select-none">
                            {currency.symbol}
                          </span>
                          <input
                            type="number"
                            min="0"
                            value={maxMonthlyBudget}
                            onChange={(e) => setMaxMonthlyBudget(e.target.value)}
                            placeholder={currency.symbol === '₹' ? '75000' : '2500'}
                            className="w-full pl-16 pr-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* === E. GIVEAWAY CAMPAIGN === */}
                {campaignType === 'Giveaway Campaign' && (
                  <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-6 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-pink-500 to-rose-600 flex items-center justify-center text-white shadow-sm">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-[rgb(var(--color-text-primary))]">
                          Giveaway Campaign Rules & Prize Details <span className="text-red-500">*</span>
                        </h2>
                        <p className="text-xs sm:text-sm text-[rgb(var(--color-text-secondary))]">
                          Choose the entry rules for participants and configure the prize package
                        </p>
                      </div>
                    </div>

                    {/* Giveaway Rule Selection */}
                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Campaign / Giveaway Rule <span className="text-red-500">*</span>
                      </label>
                      <div className="space-y-2.5">
                        {GIVEAWAY_RULES.map((rule) => {
                          const isSelected = giveawayRule === rule.id;
                          return (
                            <button
                              key={rule.id}
                              type="button"
                              onClick={() => setGiveawayRule(rule.id)}
                              className={`w-full p-4 rounded-xl text-left transition-all border flex items-center justify-between gap-3 ${
                                isSelected
                                  ? 'bg-[rgb(var(--color-background-secondary))] border-[rgb(var(--color-primary))] ring-2 ring-[rgb(var(--color-primary))] shadow-sm'
                                  : 'bg-[rgb(var(--color-background-secondary))] border-[rgb(var(--color-border-medium))] hover:border-[rgb(var(--color-primary))] opacity-85 hover:opacity-100'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                  isSelected ? 'bg-[rgb(var(--color-primary))] border-[rgb(var(--color-primary))] text-white' : 'border-[rgb(var(--color-border-strong))]'
                                }`}>
                                  {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                </div>
                                <span className="text-xs sm:text-sm font-semibold text-[rgb(var(--color-text-primary))]">
                                  {rule.label}
                                </span>
                              </div>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                rule.isPaid ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              }`}>
                                {rule.isPaid ? 'Paid + Prize' : 'Barter / No Cash Fee'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* If paid rule is selected: show budget range */}
                    {GIVEAWAY_RULES.find((r) => r.id === giveawayRule)?.isPaid && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-4 pt-2">
                        <div className="text-sm font-semibold text-[rgb(var(--color-text-primary))]">
                          Creator Cash Fee Range ({currency.code}) (in addition to prizes) <span className="text-red-500">*</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs text-[rgb(var(--color-text-secondary))] mb-1">
                              Min Budget ({currency.symbol})
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] text-xs font-bold text-[rgb(var(--color-text-secondary))] select-none">
                                {currency.symbol}
                              </span>
                              <input
                                type="number"
                                min="0"
                                value={minBudget}
                                onChange={(e) => setMinBudget(e.target.value)}
                                placeholder={currency.symbol === '₹' ? '10000' : '300'}
                                className="w-full pl-14 pr-4 py-2.5 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs text-[rgb(var(--color-text-secondary))] mb-1">
                              Max Budget ({currency.symbol})
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] text-xs font-bold text-[rgb(var(--color-text-secondary))] select-none">
                                {currency.symbol}
                              </span>
                              <input
                                type="number"
                                min="0"
                                value={maxBudget}
                                onChange={(e) => setMaxBudget(e.target.value)}
                                placeholder={currency.symbol === '₹' ? '30000' : '1000'}
                                className="w-full pl-14 pr-4 py-2.5 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                              />
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Prize Type */}
                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Prize Offering Provided <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={giveawayPrizeType}
                        onChange={(e) => setGiveawayPrizeType(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                      >
                        {BARTER_OFFERING_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    {giveawayPrizeType === 'Other' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                        <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                          Specify Other Prize Offering
                        </label>
                        <input
                          type="text"
                          value={giveawayOtherPrize}
                          onChange={(e) => setGiveawayOtherPrize(e.target.value)}
                          placeholder="e.g., iPhone 17 Pro Max + 1 Year Free Subscription"
                          className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))]"
                        />
                      </motion.div>
                    )}

                    <div>
                      <label className="block text-sm font-semibold text-[rgb(var(--color-text-primary))] mb-2">
                        Giveaway Description & Winner Selection Terms <span className="text-xs font-normal text-[rgb(var(--color-text-tertiary))] ml-1">(Optional)</span>
                      </label>
                      <textarea
                        value={giveawayPrizeDescription}
                        onChange={(e) => setGiveawayPrizeDescription(e.target.value)}
                        rows={4}
                        placeholder={getGiveawayPrizePlaceholder(giveawayPrizeType)}
                        className="w-full px-4 py-3 rounded-xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] text-[rgb(var(--color-text-primary))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--color-primary))] resize-none"
                      />
                    </div>
                  </div>
                )}

                {/* Step 2 Actions */}
                <div className="flex justify-between gap-4 pt-4">
                  <motion.button
                    type="button"
                    onClick={handleBack}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="px-6 sm:px-8 py-4 rounded-xl bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-medium))] font-bold hover:border-[rgb(var(--color-primary))] transition-all flex items-center gap-2 text-base"
                  >
                    <ArrowLeft className="w-5 h-5" />
                    <span>Back to Step 1</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    onClick={handleNext}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="px-6 sm:px-8 py-4 rounded-xl gradient-primary text-white font-bold hover:shadow-primary-glow-hover transition-all flex items-center gap-2 text-base shadow-md"
                  >
                    <span>Review Campaign</span>
                    <ArrowRight className="w-5 h-5" />
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* ========================================================
                STEP 3: REVIEW & LAUNCH SUMMARY
                ======================================================== */}
            {currentStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-8"
              >
                <div>
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[rgb(var(--color-text-primary))] mb-2">
                    {isEditing ? 'Step 3: Review & Save Changes' : 'Step 3: Review & Launch'}
                  </h1>
                  <p className="text-base sm:text-lg text-[rgb(var(--color-text-secondary))]">
                    {isEditing
                      ? 'Review your updated campaign configuration before saving your changes.'
                      : 'Review your campaign configuration before making it live to creators worldwide.'}
                  </p>
                </div>

                {/* Main Preview Card */}
                <div className="glass rounded-2xl p-6 sm:p-8 border border-[rgb(var(--color-border-light))] space-y-6 shadow-sm">
                  {/* Campaign Header Card */}
                  <div className="p-6 rounded-2xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-[rgb(var(--color-primary))] border border-blue-500/20">
                          {campaignType}
                        </span>
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-[rgb(var(--color-text-secondary))]">
                          {campaignGoal}
                        </span>
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-[rgb(var(--color-text-secondary))]">
                          {niche}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        className="text-xs font-bold text-[rgb(var(--color-primary))] hover:underline"
                      >
                        Edit Essentials
                      </button>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-bold text-[rgb(var(--color-text-primary))]">
                      {title}
                    </h2>

                    <p className="text-sm text-[rgb(var(--color-text-secondary))] leading-relaxed">
                      {description}
                    </p>

                    <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-[rgb(var(--color-border-light))] text-xs text-[rgb(var(--color-text-secondary))]">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-[rgb(var(--color-text-tertiary))]" />
                        <span>Timeline: {startDate} to {endDate}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-[rgb(var(--color-text-tertiary))]" />
                        <span>Creators: {influencersNeeded} needed</span>
                      </div>
                    </div>
                  </div>

                  {/* Key Highlights Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Compensation Box */}
                    <div className="p-5 rounded-2xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] space-y-2">
                      <div className="text-xs font-bold text-[rgb(var(--color-text-tertiary))] uppercase tracking-wider">
                        Compensation / Structure
                      </div>
                      <div className="text-lg font-bold text-[rgb(var(--color-text-primary))]">
                        {campaignType === 'Paid Collaboration' && `${currency.symbol}${minBudget} - ${currency.symbol}${maxBudget} ${currency.code} ${isNegotiable ? '(Negotiable)' : ''}`}
                        {campaignType === 'Barter Collaboration' && `Barter: ${barterOfferingType === 'Other' ? otherOffering : barterOfferingType}`}
                        {campaignType === 'Affiliate Partnership' && `${commissionValue} (${commissionType})`}
                        {campaignType === 'Long Term Ambassador' && `${currency.symbol}${minMonthlyBudget} - ${currency.symbol}${maxMonthlyBudget}/mo ${currency.code}`}
                        {campaignType === 'Giveaway Campaign' && (
                          GIVEAWAY_RULES.find((r) => r.id === giveawayRule)?.isPaid
                            ? `${currency.symbol}${minBudget} - ${currency.symbol}${maxBudget} ${currency.code} + ${giveawayPrizeType === 'Other' ? giveawayOtherPrize : giveawayPrizeType}`
                            : `${giveawayPrizeType === 'Other' ? giveawayOtherPrize : giveawayPrizeType}`
                        )}
                      </div>
                      <p className="text-xs text-[rgb(var(--color-text-secondary))]">
                        {campaignType === 'Long Term Ambassador' && `Duration: ${ambassadorDuration === 'Custom' ? customDuration : ambassadorDuration}`}
                        {campaignType === 'Affiliate Partnership' && `Tracking: ${trackingMethod}`}
                        {campaignType === 'Giveaway Campaign' && `Rule: ${giveawayRule}`}
                      </p>
                    </div>

                    {/* Platforms */}
                    <div className="p-5 rounded-2xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] space-y-2">
                      <div className="text-xs font-bold text-[rgb(var(--color-text-tertiary))] uppercase tracking-wider">
                        Platforms Selected
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {selectedPlatforms.map((p) => (
                          <div key={p} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-light))] text-xs font-medium text-[rgb(var(--color-text-primary))]">
                            <PlatformIcon name={p} className="w-3.5 h-3.5" />
                            <span>{normalizePlatformName(p)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Location & Demographics */}
                    <div className="p-5 rounded-2xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] space-y-2">
                      <div className="text-xs font-bold text-[rgb(var(--color-text-tertiary))] uppercase tracking-wider">
                        Target Demographics
                      </div>
                      <div className="text-xs text-[rgb(var(--color-text-primary))] space-y-1">
                        <p>📍 {country} {state && state !== 'All States' ? `(${state})` : ''}</p>
                        <p>💰 Currency: <span className="font-semibold text-[rgb(var(--color-primary))]">{currency.code} ({currency.symbol})</span></p>
                        <p>👥 Gender: {gender} • Age: {ageRanges.join(', ') || 'Any'}</p>
                        <p>🗣️ Languages: {languages.join(', ') || 'Any'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Content Deliverables Breakdown */}
                  <div className="p-5 rounded-2xl bg-[rgb(var(--color-background-secondary))] border border-[rgb(var(--color-border-medium))] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-[rgb(var(--color-text-tertiary))] uppercase tracking-wider">
                        Deliverables Expected per Creator
                      </div>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        className="text-xs font-bold text-[rgb(var(--color-primary))] hover:underline"
                      >
                        Edit Deliverables
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {deliverablesCart.map((item) => (
                        <div
                          key={item.type}
                          className="px-4 py-2.5 rounded-xl bg-[rgb(var(--color-background-primary))] border border-[rgb(var(--color-border-medium))] flex items-center gap-2 text-sm font-bold text-[rgb(var(--color-text-primary))]"
                        >
                          <span className="w-6 h-6 rounded-lg bg-blue-500/10 text-[rgb(var(--color-primary))] flex items-center justify-center text-xs">
                            {item.quantity}x
                          </span>
                          <span>{item.type}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Final Launch Actions */}
                <div className="flex justify-between gap-4 pt-4">
                  <motion.button
                    type="button"
                    onClick={handleBack}
                    disabled={submitting}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="px-6 sm:px-8 py-4 rounded-xl bg-[rgb(var(--color-background-secondary))] text-[rgb(var(--color-text-primary))] border border-[rgb(var(--color-border-medium))] font-bold hover:border-[rgb(var(--color-primary))] transition-all flex items-center gap-2 text-base disabled:opacity-60"
                  >
                    <ArrowLeft className="w-5 h-5" />
                    <span>Back to Edit</span>
                  </motion.button>

                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="px-8 sm:px-12 py-4 rounded-xl gradient-primary text-white font-bold hover:shadow-primary-glow-hover transition-all flex items-center gap-3 text-base shadow-lg disabled:opacity-60"
                  >
                    <TrendingUp className="w-5 h-5" />
                    <span>
                      {submitting
                        ? (isEditing ? 'Saving Changes...' : 'Launching Campaign...')
                        : (isEditing ? 'Save Changes' : 'Launch Campaign')}
                    </span>
                  </motion.button>
                </div>
              </motion.div>
            )}

          </form>
      </main>
    </div>
  );
}