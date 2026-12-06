const TOKEN_KEY = 'collabiko_access_token';
const USER_TYPE_KEY = 'collabiko_user_type';
export const INTENDED_PATH_KEY = 'collabiko_intended_path';
export const SESSION_EXPIRED_KEY = 'collabiko_session_expired';
export const SESSION_EXPIRED_RESTORE_PATH_KEY = 'collabiko_session_expired_restore_path';

export function setSessionExpiredRestorePath(path: string): void {
  try {
    sessionStorage.setItem(SESSION_EXPIRED_RESTORE_PATH_KEY, path);
  } catch {
    /* ignore */
  }
}

export function popSessionExpiredRestorePath(): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_EXPIRED_RESTORE_PATH_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(SESSION_EXPIRED_RESTORE_PATH_KEY);
    return raw;
  } catch {
    return null;
  }
}

export function clearSessionExpiredRestorePath(): void {
  try {
    sessionStorage.removeItem(SESSION_EXPIRED_RESTORE_PATH_KEY);
  } catch {
    /* ignore */
  }
}

export interface JwtPayload {
  sub?: string;
  userType?: 'influencer' | 'brand';
  exp?: number;
  iat?: number;
  [key: string]: unknown;
}

/**
 * Safely parse a JWT payload on the client without external libraries.
 */
export function parseJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4 !== 0) {
      base64 += '=';
    }
    const binary = atob(base64);
    let jsonStr: string;
    if (typeof TextDecoder !== 'undefined') {
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      jsonStr = new TextDecoder().decode(bytes);
    } else {
      jsonStr = decodeURIComponent(
        binary
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
    }
    return JSON.parse(jsonStr) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Validates that a token is a well-formed JWT and has not expired.
 */
export function isTokenValid(token: string | null): boolean {
  if (!token || typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (!trimmed) return false;

  const payload = parseJwt(trimmed);
  if (!payload) return false;

  if (typeof payload.exp === 'number') {
    const nowInSeconds = Math.floor(Date.now() / 1000);
    if (payload.exp <= nowInSeconds) {
      return false;
    }
  }

  return true;
}

export function setSessionExpiredNotice(message = 'Your session has expired. Please sign in again.'): void {
  try {
    sessionStorage.setItem(SESSION_EXPIRED_KEY, message);
  } catch {
    /* ignore */
  }
}

export function popSessionExpiredNotice(): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_EXPIRED_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(SESSION_EXPIRED_KEY);
    return raw;
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;

  if (!isTokenValid(token)) {
    setSessionExpiredNotice();
    clearAuth();
    return null;
  }

  return token;
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_TYPE_KEY);
}

export function setUserType(userType: 'influencer' | 'brand'): void {
  localStorage.setItem(USER_TYPE_KEY, userType);
}

export function getUserType(): 'influencer' | 'brand' | null {
  const token = getToken();
  if (!token) return null;

  const payload = parseJwt(token);
  if (payload?.userType === 'influencer' || payload?.userType === 'brand') {
    return payload.userType;
  }

  const t = localStorage.getItem(USER_TYPE_KEY);
  if (t === 'influencer' || t === 'brand') return t;
  return null;
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

export interface RoleMismatchNotice {
  actualRole: 'influencer' | 'brand';
  attemptedRole: 'influencer' | 'brand';
}

export const ROLE_MISMATCH_NOTICE_KEY = 'collabiko_role_mismatch_notice';
export const ROLE_MISMATCH_EVENT = 'collabiko_role_mismatch_notice_event';

export function setRoleMismatchNotice(notice: RoleMismatchNotice): void {
  try {
    sessionStorage.setItem(ROLE_MISMATCH_NOTICE_KEY, JSON.stringify(notice));
    window.dispatchEvent(new CustomEvent(ROLE_MISMATCH_EVENT, { detail: notice }));
  } catch {
    /* ignore */
  }
}

export function popRoleMismatchNotice(): RoleMismatchNotice | null {
  try {
    const raw = sessionStorage.getItem(ROLE_MISMATCH_NOTICE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(ROLE_MISMATCH_NOTICE_KEY);
    const parsed = JSON.parse(raw);
    if (parsed && (parsed.actualRole === 'brand' || parsed.actualRole === 'influencer')) {
      return parsed as RoleMismatchNotice;
    }
    return null;
  } catch {
    return null;
  }
}
