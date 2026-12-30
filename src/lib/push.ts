import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import type { ActionPerformed, PushNotificationSchema, Token } from '@capacitor/push-notifications';
import { backendApi } from './api';

export const isPushConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_PROJECT_ID &&
    import.meta.env.VITE_FIREBASE_SENDER_ID &&
    import.meta.env.VITE_FIREBASE_VAPID_KEY,
);

const DEFAULT_CHANNEL_ID = 'juet_default';

let listenersInitialized = false;
let cachedDeviceToken: string | null = null;
let onForegroundCb: ((title: string, body: string, url?: string) => void) | null = null;
let onTapCb: ((url: string) => void) | null = null;

function sanitizeInternalPath(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  return undefined;
}

/**
 * Requests browser / WebView / native Android notification permission safely.
 * Returns 'granted', 'denied', 'default', or 'unsupported'.
 */
export async function requestNotificationPermission(): Promise<
  'granted' | 'denied' | 'default' | 'unsupported'
> {
  if (Capacitor.isNativePlatform()) {
    try {
      const current = await PushNotifications.checkPermissions();
      if (current.receive === 'granted') return 'granted';
      const req = await PushNotifications.requestPermissions();
      return req.receive === 'granted' ? 'granted' : req.receive === 'denied' ? 'denied' : 'default';
    } catch {
      return 'denied';
    }
  }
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

/**
 * Registers native Android FCM push notifications via @capacitor/push-notifications.
 * Safe no-op on web builds or when permission has not been granted yet.
 */
export async function registerNativePush(options?: {
  promptIfNeeded?: boolean;
  onForeground?: (title: string, body: string, url?: string) => void;
  onTap?: (url: string) => void;
}): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;

  if (options?.onForeground) onForegroundCb = options.onForeground;
  if (options?.onTap) onTapCb = options.onTap;

  if (!listenersInitialized) {
    listenersInitialized = true;

    try {
      await PushNotifications.createChannel({
        id: DEFAULT_CHANNEL_ID,
        name: 'JUET Connect Alerts',
        description: 'Club notices, replies, event reminders, and payment updates',
        importance: 4,
        visibility: 1,
        vibration: true,
      });
    } catch {
      // Non-fatal on older Android versions or if channel creation is unsupported
    }

    await PushNotifications.addListener('registration', (token: Token) => {
      cachedDeviceToken = token.value;
      void syncDevicePushToken(token.value);
    });

    await PushNotifications.addListener('registrationError', () => {
      // Silently ignore when google-services.json is absent in local/debug builds
    });

    await PushNotifications.addListener(
      'pushNotificationReceived',
      (notification: PushNotificationSchema) => {
        const title = notification.title ?? 'JUET Connect';
        const body = notification.body ?? '';
        const url = sanitizeInternalPath(
          (notification.data as Record<string, unknown> | undefined)?.url,
        );
        onForegroundCb?.(title, body, url);
      },
    );

    await PushNotifications.addListener(
      'pushNotificationActionPerformed',
      (action: ActionPerformed) => {
        const url = sanitizeInternalPath(
          (action.notification.data as Record<string, unknown> | undefined)?.url,
        );
        if (url) onTapCb?.(url);
      },
    );
  }

  try {
    let status = await PushNotifications.checkPermissions();
    if (status.receive === 'prompt' && options?.promptIfNeeded) {
      status = await PushNotifications.requestPermissions();
    }
    if (status.receive !== 'granted') return false;

    if (cachedDeviceToken) {
      void syncDevicePushToken(cachedDeviceToken);
    }
    await PushNotifications.register();
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns the cached FCM device token if this native Android session registered one.
 */
export function getRegisteredPushToken(): string | null {
  return cachedDeviceToken;
}

/**
 * Re-syncs an already-obtained FCM device token after Supabase sign-in.
 */
export async function flushCachedPushToken(): Promise<void> {
  if (cachedDeviceToken) {
    await syncDevicePushToken(cachedDeviceToken);
  }
}
