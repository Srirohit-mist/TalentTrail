const LAST_ROUTE_PREFIX = 'talenttrail_last_route_';

// Pages that must never be stored as a "continue where I left off" target.
const NON_RESUMABLE_PATHS = new Set(['/', '/auth', '/onboarding']);

/** True when a stored path is a safe in-app route that can be reopened after login. */
export function isResumablePath(path: string | null | undefined): path is string {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return false;
  const pathname = path.split('?')[0];
  return !NON_RESUMABLE_PATHS.has(pathname);
}

function storageKey(userId: string) {
  return `${LAST_ROUTE_PREFIX}${userId}`;
}

/** Saves the last real app page the user was on, per account. */
export function saveLastRoute(userId: string | undefined | null, path: string) {
  if (!userId || !isResumablePath(path) || typeof window === 'undefined') return;
  try {
    localStorage.setItem(storageKey(userId), path);
  } catch {
    // Storage can be unavailable in private mode; resuming is best-effort.
  }
}

/** Returns the page the account last visited, or null when there is nothing safe to resume. */
export function getLastRoute(userId: string | undefined | null): string | null {
  if (!userId || typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(storageKey(userId));
    return isResumablePath(stored) ? stored : null;
  } catch {
    return null;
  }
}

type SessionUser = { _id?: string; role?: string; profileCompleted?: boolean };

/**
 * Where an account should land after signing in.
 * New / incomplete profiles go to onboarding; returning users resume their last page.
 */
export function resolvePostAuthRoute(user: SessionUser): string {
  if (user.role === 'admin') return '/admin';
  if (!user.profileCompleted) return '/onboarding';
  return getLastRoute(user._id) || '/dashboard';
}

export function clearLastRoute(userId: string | undefined | null) {
  if (!userId || typeof window === 'undefined') return;
  try {
    localStorage.removeItem(storageKey(userId));
  } catch {
    // ignore
  }
}
