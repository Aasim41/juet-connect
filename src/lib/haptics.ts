/**
 * Lightweight native-safe tactile feedback for Android WebView and mobile browsers.
 * Fails silently on desktop browsers or devices without vibration support.
 */
export function triggerHaptic(kind: 'light' | 'medium' | 'success' = 'light'): void {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    if (kind === 'success') {
      navigator.vibrate([10, 40, 14]);
    } else if (kind === 'medium') {
      navigator.vibrate(18);
    } else {
      navigator.vibrate(8);
    }
  } catch {
    // Ignore restricted vibration permissions
  }
}
