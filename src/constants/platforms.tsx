import { Sparkles } from 'lucide-react';

export interface SocialPlatformConfig {
  id: string;
  name: string;
  color: string;
  aliases: string[];
  sampleStats?: {
    followers: string;
    engagement: string;
    avgLikes: string;
    avgComments: string;
  };
}

export const SOCIAL_PLATFORMS: SocialPlatformConfig[] = [
  {
    id: 'instagram',
    name: 'Instagram',
    color: '#E4405F',
    aliases: ['instagram', 'ig', 'insta'],
    sampleStats: {
      followers: '250K',
      engagement: '9.2%',
      avgLikes: '23K',
      avgComments: '1.2K',
    },
  },
  {
    id: 'youtube',
    name: 'Youtube',
    color: '#FF0000',
    aliases: ['youtube', 'yt', 'you tube'],
    sampleStats: {
      followers: '120K',
      engagement: '7.8%',
      avgLikes: '9.4K',
      avgComments: '890',
    },
  },
  {
    id: 'whatsapp',
    name: 'Whatsapp',
    color: '#25D366',
    aliases: ['whatsapp', 'wa', 'whats app'],
    sampleStats: {
      followers: '45K',
      engagement: '12.4%',
      avgLikes: '3.5K',
      avgComments: '650',
    },
  },
  {
    id: 'facebook',
    name: 'Facebook',
    color: '#1877F2',
    aliases: ['facebook', 'fb'],
    sampleStats: {
      followers: '65K',
      engagement: '5.2%',
      avgLikes: '3.1K',
      avgComments: '420',
    },
  },
  {
    id: 'tiktok',
    name: 'Tiktok',
    color: '#000000',
    aliases: ['tiktok', 'tik tok', 'tt'],
    sampleStats: {
      followers: '340K',
      engagement: '11.5%',
      avgLikes: '42K',
      avgComments: '2.8K',
    },
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    color: '#0A66C2',
    aliases: ['linkedin', 'linked in', 'li'],
    sampleStats: {
      followers: '35K',
      engagement: '4.8%',
      avgLikes: '1.2K',
      avgComments: '210',
    },
  },
  {
    id: 'x.com',
    name: 'X.com',
    color: '#000000',
    aliases: ['x.com', 'x', 'twitter', 'x/twitter', 'x / twitter'],
    sampleStats: {
      followers: '85K',
      engagement: '6.5%',
      avgLikes: '4.5K',
      avgComments: '650',
    },
  },
  {
    id: 'threads',
    name: 'Threads',
    color: '#000000',
    aliases: ['threads', 'meta threads'],
    sampleStats: {
      followers: '60K',
      engagement: '8.1%',
      avgLikes: '3.8K',
      avgComments: '540',
    },
  },
];

/** Canonical list of platform display names in standard order */
export const PLATFORM_NAMES = SOCIAL_PLATFORMS.map((p) => p.name);

/** Canonical list of platform IDs in standard order */
export const PLATFORM_IDS = SOCIAL_PLATFORMS.map((p) => p.id);

/**
 * Resolves a platform name, id, or alias to its canonical SocialPlatformConfig.
 */
export function getPlatformConfig(nameOrId: string | null | undefined): SocialPlatformConfig | undefined {
  if (!nameOrId) return undefined;
  const clean = nameOrId.trim().toLowerCase();

  return SOCIAL_PLATFORMS.find((p) => {
    if (p.id.toLowerCase() === clean) return true;
    if (p.name.toLowerCase() === clean) return true;
    return p.aliases.some((alias) => alias.toLowerCase() === clean || clean.includes(alias));
  });
}

/**
 * Returns the canonical display name (e.g. 'twitter' -> 'X.com', 'tiktok' -> 'Tiktok')
 */
export function normalizePlatformName(nameOrId: string | null | undefined, fallback?: string): string {
  const cfg = getPlatformConfig(nameOrId);
  if (cfg) return cfg.name;
  if (nameOrId) {
    const trimmed = nameOrId.trim();
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }
  return fallback ?? 'Unknown';
}

/**
 * Returns the canonical platform ID (e.g. 'Twitter' -> 'x.com', 'TikTok' -> 'tiktok')
 */
export function normalizePlatformId(nameOrId: string | null | undefined): string {
  const cfg = getPlatformConfig(nameOrId);
  return cfg ? cfg.id : (nameOrId?.trim().toLowerCase() ?? '');
}

/**
 * Reusable, high-fidelity SVG Icon component for all supported social media platforms.
 */
export const PlatformIcon = ({
  name,
  className = 'w-4 h-4',
}: {
  name: string;
  className?: string;
}) => {
  const normalized = (name || '').toLowerCase().trim();

  // 1. Instagram
  if (normalized.includes('instagram') || normalized === 'ig') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    );
  }

  // 2. Youtube
  if (normalized.includes('youtube') || normalized === 'yt') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    );
  }

  // 3. Whatsapp
  if (normalized.includes('whatsapp') || normalized === 'wa') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.32a8.04 8.04 0 0 1-1.25-4.37c0-4.54 3.7-8.24 8.24-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.69 8.23-8.23 8.23zm4.52-6.17c-.25-.12-1.46-.72-1.68-.8-.23-.08-.39-.12-.56.13-.16.24-.64.81-.79.98-.14.16-.29.18-.54.06-.25-.12-1.29-.47-2.52-1.57-.96-.85-1.61-1.91-1.8-2.24-.18-.33-.02-.5.11-.63.11-.11.25-.29.37-.43.12-.14.16-.25.24-.41.08-.16.04-.3-.02-.43-.06-.12-.55-1.32-.75-1.82-.2-.48-.4-.42-.55-.42h-.47c-.16 0-.43.06-.65.3-.23.25-.84.82-.84 1.98s.84 2.28.96 2.44c.12.16 1.66 2.53 4.02 3.55.56.24 1 .39 1.34.5.6.18 1.14.15 1.57.09.48-.07 1.48-.61 1.69-1.19.2-.59.2-1.09.14-1.19-.06-.11-.22-.17-.47-.29z" />
      </svg>
    );
  }

  // 4. Facebook
  if (normalized.includes('facebook') || normalized === 'fb') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    );
  }

  // 5. Tiktok
  if (normalized.includes('tiktok') || normalized === 'tt') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor">
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-1-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 2.89 3.5 2.78 1.43-.03 2.73-.89 3.29-2.19.26-.54.36-1.14.36-1.74.01-4.88 0-9.76.01-14.64z" />
      </svg>
    );
  }

  // 6. LinkedIn
  if (normalized.includes('linkedin') || normalized === 'li') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor">
        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
      </svg>
    );
  }

  // 7. X.com (formerly Twitter)
  if (normalized.includes('x.com') || normalized === 'x' || normalized.includes('twitter')) {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }

  // 8. Threads
  if (normalized.includes('threads')) {
    return (
      <svg className={className} viewBox="0 0 192 192" fill="currentColor">
        <path d="M141.537 88.9883C140.71 88.5919 139.87 88.2104 139.019 87.8451C137.537 60.5382 122.616 44.905 97.5619 44.745C97.4484 44.7443 97.3355 44.7443 97.222 44.7443C82.2364 44.7443 69.7731 51.1409 62.102 62.7807L75.881 72.2328C81.6116 63.5383 90.6052 61.6848 97.2286 61.6848C97.3051 61.6848 97.3819 61.6848 97.4576 61.6855C105.707 61.7381 111.932 64.1366 115.961 68.814C118.893 72.2193 120.854 76.925 121.825 82.8638C114.511 81.6207 106.601 81.2385 98.145 81.7233C74.3247 83.0954 59.0111 96.9879 60.0396 116.292C60.5615 126.084 65.4397 134.508 73.775 140.011C80.8224 144.663 89.899 146.938 99.3323 146.423C111.79 145.74 121.563 140.987 128.381 132.296C133.559 125.696 136.834 117.143 138.28 106.366C144.217 109.949 148.617 114.664 151.047 120.332C155.179 129.967 155.42 145.8 142.501 158.708C131.182 170.016 117.576 174.908 97.0135 175.059C74.2042 174.89 56.9538 167.575 45.7381 153.317C35.2355 139.966 29.8077 120.682 29.6052 96C29.8077 71.3178 35.2355 52.0336 45.7381 38.6827C56.9538 24.4249 74.2039 17.11 97.0132 16.9405C119.988 17.1113 137.539 24.4614 149.184 38.788C154.894 45.8136 159.199 54.6488 162.037 64.9503L178.184 60.6422C174.744 47.9622 169.331 37.0357 161.965 27.974C147.036 9.60668 125.202 0.195148 97.0695 0H96.9569C68.8816 0.19447 47.2921 9.6418 32.7883 28.0793C19.8819 44.4864 13.2244 67.3157 13.0007 95.9325L13 96L13.0007 96.0675C13.2244 124.684 19.8819 147.514 32.7883 163.921C47.2921 182.358 68.8816 191.806 96.9569 192H97.0695C122.03 191.827 139.624 185.292 154.118 170.811C173.081 151.866 172.51 128.119 166.26 113.541C161.776 103.087 153.227 94.5962 141.537 88.9883ZM98.4405 129.507C88.0005 130.095 77.1544 125.409 76.6196 115.372C76.2232 107.93 81.9158 99.626 99.0812 98.6368C101.047 98.5234 102.976 98.468 104.871 98.468C111.106 98.468 116.939 99.0737 122.242 100.233C120.264 124.935 108.662 128.946 98.4405 129.507Z" />
      </svg>
    );
  }

  return <Sparkles className={className} />;
};
