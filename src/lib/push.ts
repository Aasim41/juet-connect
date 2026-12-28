import { backendApi } from './api';

export const isPushConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_PROJECT_ID &&
    import.meta.env.VITE_FIREBASE_SENDER_ID &&
    import.meta.env.VITE_FIREBASE_VAPID_KEY,
);

/**
 * Requests browser / WebView notification permission safely.
 * Returns 'granted', 'denied', 'default', or 'unsupported'.
 */
export async function requestNotificationPermission(): Promise<
  'granted' | 'denied' | 'default' | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

/**
 * Sends a device token to Supabase when the live backend is configured.
 */
export async function syncDevicePushToken(token: string): Promise<boolean> {
  if (!backendApi.isReady || !token.trim()) return false;
  try {
    const { error } = await backendApi.registerDeviceToken(token.trim());
    return !error;
  } catch {
    return false;
  }
}
