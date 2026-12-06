import { useState, useEffect } from 'react';
import { CheckCircle } from 'lucide-react';

export type Gender = 'female' | 'male';

export const DUMMY_FEMALE_AVATAR = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="100%" height="100%"><defs><linearGradient id="gf" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23EC4899"/><stop offset="50%" stop-color="%238B5CF6"/><stop offset="100%" stop-color="%236366F1"/></linearGradient></defs><rect width="160" height="160" rx="32" fill="url(%23gf)"/><circle cx="80" cy="56" r="26" fill="%23FFFFFF" fill-opacity="0.95"/><path d="M48 54 C46 76 52 90 52 90 C56 74 60 62 80 62 C100 62 104 74 108 90 C108 90 114 76 112 54 C110 32 96 28 80 28 C64 28 50 32 48 54 Z" fill="%234A044E" fill-opacity="0.25"/><path d="M30 142 C30 112 52 96 80 96 C108 96 130 112 130 142 Z" fill="%23FFFFFF" fill-opacity="0.95"/></svg>`;

export const DUMMY_MALE_AVATAR = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="100%" height="100%"><defs><linearGradient id="gm" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%233B82F6"/><stop offset="50%" stop-color="%232563EB"/><stop offset="100%" stop-color="%231D4ED8"/></linearGradient></defs><rect width="160" height="160" rx="32" fill="url(%23gm)"/><circle cx="80" cy="58" r="26" fill="%23FFFFFF" fill-opacity="0.95"/><path d="M30 142 C30 112 52 96 80 96 C108 96 130 112 130 142 Z" fill="%23FFFFFF" fill-opacity="0.95"/></svg>`;

export const DUMMY_FEMALE_PHOTO =
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80';
export const DUMMY_MALE_PHOTO =
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80';

export function detectGender(
  name?: string | null,
  username?: string | null,
  bio?: string | null,
  niches?: string[] | null
): Gender {
  const text = `${name || ''} ${username || ''} ${bio || ''}`.toLowerCase();

  // 1. Explicit pronouns / keywords
  if (/\b(she|her|hers|woman|female|girl|queen|mom|mother|lady|miss|mrs|ms)\b/i.test(text)) {
    return 'female';
  }
  if (/\b(he|him|his|man|male|guy|king|dad|father|mr|boy)\b/i.test(text)) {
    return 'male';
  }

  // 2. Common first name checks
  const firstName = (name || '').trim().split(/\s+/)[0]?.toLowerCase() || '';

  const femaleNames = new Set([
    'sandhrima', 'suresh', 'sarah', 'emma', 'olivia', 'ava', 'isabella', 'sophia', 'mia', 'charlotte',
    'amelia', 'harper', 'evelyn', 'abigail', 'emily', 'elizabeth', 'mila', 'ella', 'avery', 'sofia',
    'camila', 'aria', 'scarlett', 'victoria', 'madison', 'luna', 'grace', 'chloe', 'penelope', 'layla',
    'riley', 'zoey', 'nora', 'lily', 'eleanor', 'hannah', 'lillian', 'addison', 'aubrey', 'ellie',
    'stella', 'natalie', 'zoe', 'leah', 'hazel', 'violet', 'aurora', 'savannah', 'audrey', 'brooklyn',
    'bella', 'claire', 'skylar', 'lucy', 'paisley', 'everly', 'anna', 'caroline', 'nova', 'genesis',
    'emilia', 'kennedy', 'samantha', 'maya', 'willow', 'kinsley', 'naomi', 'aaliyah', 'elena',
    'ariana', 'allison', 'gabriella', 'alice', 'madelyn', 'cora', 'ruby', 'eva', 'serenity', 'autumn',
    'adeline', 'hailey', 'gianna', 'valentina', 'isla', 'eliana', 'quinn', 'nevaeh', 'ivy', 'sadie',
    'piper', 'lydia', 'alexa', 'josephine', 'emery', 'julia', 'delilah', 'arianna', 'vivian', 'kaylee',
    'ananya', 'priya', 'pooja', 'deepika', 'sneha', 'kavya', 'divya', 'anushka', 'shreya', 'neha',
    'riya', 'tanvi', 'swati', 'meera', 'aarti', 'jyoti', 'simran', 'parvati', 'lakshmi', 'fatima',
    'aisha', 'zainab', 'mariam', 'noor', 'yasmin', 'salma', 'amira', 'huda', 'dina', 'mary', 'jessica'
  ]);

  const maleNames = new Set([
    'davis', 'cyber', 'john', 'david', 'michael', 'james', 'robert', 'william', 'joseph', 'charles', 'thomas',
    'christopher', 'daniel', 'matthew', 'anthony', 'donald', 'mark', 'paul', 'steven', 'andrew', 'kenneth',
    'joshua', 'george', 'kevin', 'brian', 'edward', 'ronald', 'timothy', 'jason', 'jeffrey', 'ryan',
    'jacob', 'gary', 'nicholas', 'eric', 'jonathan', 'stephen', 'larry', 'justin', 'scott', 'brandon',
    'benjamin', 'samuel', 'gregory', 'frank', 'alexander', 'raymond', 'patrick', 'jack', 'dennis', 'jerry',
    'tyler', 'aaron', 'jose', 'adam', 'nathan', 'henry', 'douglas', 'zachary', 'peter', 'kyle',
    'walter', 'ethan', 'jeremy', 'harold', 'keith', 'christian', 'roger', 'noah', 'gerald', 'carl',
    'terry', 'sean', 'austin', 'arthur', 'lawrence', 'jesse', 'dylan', 'bryan', 'joe', 'jordan',
    'billy', 'bruce', 'albert', 'willie', 'gabriel', 'logan', 'alan', 'juan', 'wayne', 'roy',
    'rahul', 'rohit', 'amit', 'vikram', 'aditya', 'arjun', 'raj', 'sanjay', 'deepak', 'manoj',
    'anil', 'sunil', 'vijay', 'ajay', 'karan', 'varun', 'sid', 'alex', 'sam', 'max', 'luke', 'leo',
    'ahmed', 'mohammed', 'ali', 'omar', 'hassan', 'hussein', 'mustafa', 'tariq', 'khalid', 'youssef'
  ]);

  if (femaleNames.has(firstName)) return 'female';
  if (maleNames.has(firstName)) return 'male';

  // 3. Niche hint
  if (niches && niches.length > 0) {
    const nicheStr = niches.join(' ').toLowerCase();
    if (nicheStr.includes('beauty') || nicheStr.includes('makeup')) return 'female';
  }

  // 4. Stable deterministic hash
  let hash = 0;
  const str = (name || '') + (username || '');
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 2 === 0 ? 'female' : 'male';
}

function isValidImageUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length < 5) return false;
  // Must be an actual URL, path, or data URI
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  );
}

export interface InfluencerAvatarProps {
  src?: string | null;
  alt: string;
  name?: string;
  username?: string;
  bio?: string;
  niches?: string[];
  gender?: Gender;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  verified?: boolean;
}

export function InfluencerAvatar({
  src,
  alt,
  name,
  username,
  bio,
  niches,
  gender: explicitGender,
  size = 'lg',
  className = '',
  verified = false,
}: InfluencerAvatarProps) {
  const gender = explicitGender || detectGender(name || alt, username, bio, niches);
  const dummyPhoto = gender === 'female' ? DUMMY_FEMALE_PHOTO : DUMMY_MALE_PHOTO;
  const dummySvg = gender === 'female' ? DUMMY_FEMALE_AVATAR : DUMMY_MALE_AVATAR;

  const validOriginal = isValidImageUrl(src) ? src!.trim() : null;
  const [currentSrc, setCurrentSrc] = useState<string>(validOriginal || dummyPhoto);
  const [hasErrorOnce, setHasErrorOnce] = useState(false);

  useEffect(() => {
    const valid = isValidImageUrl(src) ? src!.trim() : null;
    setCurrentSrc(valid || dummyPhoto);
    setHasErrorOnce(false);
  }, [src, dummyPhoto]);

  const handleError = () => {
    if (!hasErrorOnce) {
      setHasErrorOnce(true);
      // Fallback to the gender dummy photo if original failed
      if (currentSrc !== dummyPhoto) {
        setCurrentSrc(dummyPhoto);
      } else {
        // Fallback to SVG data URI if photo failed
        setCurrentSrc(dummySvg);
      }
    } else {
      // Final fallback to SVG data URI
      setCurrentSrc(dummySvg);
    }
  };

  // Fixed dimensional classes matching the size prop
  const sizeClasses = {
    sm: 'w-10 h-10 min-w-[2.5rem] min-h-[2.5rem] max-w-[2.5rem] max-h-[2.5rem] rounded-xl',
    md: 'w-14 h-14 min-w-[3.5rem] min-h-[3.5rem] max-w-[3.5rem] max-h-[3.5rem] rounded-2xl',
    lg: 'w-20 h-20 min-w-[5rem] min-h-[5rem] max-w-[5rem] max-h-[5rem] rounded-2xl',
    xl: 'w-24 h-24 min-w-[6rem] min-h-[6rem] max-w-[6rem] max-h-[6rem] rounded-3xl',
  }[size];

  const badgeSize = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
    xl: 'w-7 h-7',
  }[size];

  const checkSize = {
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-3.5 h-3.5',
    xl: 'w-4 h-4',
  }[size];

  return (
    <div className={`relative shrink-0 aspect-square ${sizeClasses} ${className}`}>
      <div className={`w-full h-full aspect-square overflow-hidden bg-[rgb(var(--color-background-tertiary))] shadow-sm flex items-center justify-center ${sizeClasses}`}>
        <img
          src={currentSrc}
          alt={alt}
          onError={handleError}
          className="w-full h-full object-cover object-center aspect-square select-none pointer-events-none"
          loading="lazy"
        />
      </div>

      {verified && (
        <div
          className={`absolute -bottom-1 -right-1 ${badgeSize} bg-blue-600 rounded-full flex items-center justify-center text-white ring-2 ring-[rgb(var(--color-background-secondary))] shadow-xs`}
          title="Verified Creator"
        >
          <CheckCircle className={checkSize} />
        </div>
      )}
    </div>
  );
}

