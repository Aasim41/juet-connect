import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { ActionPerformed as LocalActionPerformed } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import type {
  ActionPerformed,
  PushNotificationSchema,
  RegistrationError,
  Token,
} from '@capacitor/push-notifications';
import { backendApi } from './api';

export const isPushConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_PROJECT_ID &&
    import.meta.env.VITE_FIREBASE_SENDER_ID &&
    import.meta.env.VITE_FIREBASE_VAPID_KEY,
);

const DEFAULT_CHANNEL_ID = 'juet_default';

let listenersInitialized = false;
let localListenersInitialized = false;
let cachedDeviceToken: string | null = null;
let lastPushError: string | null = null;
let localNotifSeq = 1000;
let onForegroundCb: ((title: string, body: string, url?: string) => void) | null = null;
let onTapCb: ((url: string) => void) | null = null;
let onErrorCb: ((message: string) => void) | null = null;

function sanitizeInternalPath(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  return undefined;
}

/**
 * Ensures the high-importance Android notification channel exists for both
 * remote FCM push notifications and Capacitor local notifications.
 */
async function ensureNotificationChannels(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await PushNotifications.createChannel({
      id: DEFAULT_CHANNEL_ID,
      name: 'JUET Connect Alerts',
      description: 'Club notices, replies, event reminders, and payment updates',
      importance: 5,
      visibility: 1,
      vibration: true,
    });
  } catch {
    // Non-fatal on older Android versions
  }
  try {
    await LocalNotifications.createChannel({
      id: DEFAULT_CHANNEL_ID,
      name: 'JUET Connect Alerts',
      description: 'Club notices, replies, event reminders, and payment updates',
      importance: 5,
      visibility: 1,
      vibration: true,
    });
  } catch {
    // Non-fatal on older Android versions
  }
}

/**
 * Displays a real native Android system notification shade banner via
 * @capacitor/local-notifications (works in foreground AND when FCM arrives while open).
 */
export async function showLocalNotification(params: {
  title: string;
  body: string;
  url?: string;
}): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return false;

    await ensureNotificationChannels();
    localNotifSeq = (localNotifSeq % 2_000_000) + 1;
    const safeUrl = sanitizeInternalPath(params.url) ?? '/notifications';

    await LocalNotifications.schedule({
      notifications: [
        {
          id: localNotifSeq,
          title: params.title,
          body: params.body,
          channelId: DEFAULT_CHANNEL_ID,
          smallIcon: 'ic_stat_juet',
          iconColor: '#1b4d3e',
          schedule: { at: new Date(Date.now() + 150) },
          extra: { url: safeUrl },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Requests browser / WebView / native Android notification permission safely
 * for both PushNotifications (FCM) and LocalNotifications.
 */
export async function requestNotificationPermission(): Promise<
  'granted' | 'denied' | 'default' | 'unsupported'
> {
  if (Capacitor.isNativePlatform()) {
    try {
      await ensureNotificationChannels();
      const pushCurrent = await PushNotifications.checkPermissions();
      const pushStatus =
        pushCurrent.receive === 'granted'
          ? pushCurrent
          : await PushNotifications.requestPermissions();

      try {
        const localCurrent = await LocalNotifications.checkPermissions();
        if (localCurrent.display !== 'granted') {
          await LocalNotifications.requestPermissions();
        }
      } catch {
        // Non-fatal if OS shares a single POST_NOTIFICATIONS dialog
      }

      return pushStatus.receive === 'granted'
        ? 'granted'
        : pushStatus.receive === 'denied'
          ? 'denied'
          : 'default';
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
    if (error) {
      lastPushError = `Token sync failed: ${error.message}`;
      onErrorCb?.(lastPushError);
      return false;
    }
    lastPushError = null;
    return true;
  } catch (err) {
    lastPushError = err instanceof Error ? err.message : 'Token sync failed.';
    onErrorCb?.(lastPushError);
    return false;
  }
}

/**
 * Registers native Android FCM push notifications + Capacitor LocalNotifications.
 * Safe no-op on web builds or when permission has not been granted yet.
 */
export async function registerNativePush(options?: {
  promptIfNeeded?: boolean;
  onForeground?: (title: string, body: string, url?: string) => void;
  onTap?: (url: string) => void;
  onError?: (message: string) => void;
}): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;

  if (options?.onForeground) onForegroundCb = options.onForeground;
  if (options?.onTap) onTapCb = options.onTap;
  if (options?.onError) onErrorCb = options.onError;

  await ensureNotificationChannels();

  if (!localListenersInitialized) {
    localListenersInitialized = true;
    await LocalNotifications.addListener(
      'localNotificationActionPerformed',
      (action: LocalActionPerformed) => {
        const url = sanitizeInternalPath(
          (action.notification.extra as Record<string, unknown> | undefined)?.url,
        );
        if (url) onTapCb?.(url);
      },
    );
  }

  if (!listenersInitialized) {
    listenersInitialized = true;

    await PushNotifications.addListener('registration', (token: Token) => {
      cachedDeviceToken = token.value;
      lastPushError = null;
      void syncDevicePushToken(token.value);
    });

    await PushNotifications.addListener('registrationError', (err: RegistrationError) => {
      lastPushError = err.error || 'Push registration failed.';
      onErrorCb?.(lastPushError);
    });

    await PushNotifications.addListener(
      'pushNotificationReceived',
      (notification: PushNotificationSchema) => {
        const title = notification.title ?? 'JUET Connect';
        const body = notification.body ?? '';
        const url = sanitizeInternalPath(
          (notification.data as Record<string, unknown> | undefined)?.url,
        );
        // Surface a REAL Android notification tray banner even while app is open!
        void showLocalNotification({ title, body, url });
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
      try {
        const localStatus = await LocalNotifications.checkPermissions();
        if (localStatus.display === 'prompt') {
          await LocalNotifications.requestPermissions();
        }
      } catch {
        // Non-fatal
      }
    }
    if (status.receive !== 'granted') return false;

    if (cachedDeviceToken) {
      void syncDevicePushToken(cachedDeviceToken);
    }
    await PushNotifications.register();
    return true;
  } catch (err) {
    lastPushError = err instanceof Error ? err.message : 'Push registration error.';
    onErrorCb?.(lastPushError);
    return false;
  }
}

export function getRegisteredPushToken(): string | null {
  return cachedDeviceToken;
}

export function getLastPushError(): string | null {
  return lastPushError;
}

export async function flushCachedPushToken(): Promise<void> {
  if (cachedDeviceToken) {
    await syncDevicePushToken(cachedDeviceToken);
  }
}
