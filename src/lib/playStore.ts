'use client';

const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.lazypu.app&showAllReviews=true';
const MARKET_URL = 'market://details?id=com.lazypu.app&showAllReviews=true';

/**
 * Opens Lazy PU's Play Store listing directly in the Google Play app on Android,
 * or in a new browser tab on web.
 */
export async function openPlayStoreReview(): Promise<void> {
  try {
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform()) {
      window.location.href = MARKET_URL;
      setTimeout(() => {
        window.open(PLAY_STORE_URL, '_system');
      }, 500);
      return;
    }
  } catch {
    // Fallback to web Play Store URL
  }
  window.open(PLAY_STORE_URL, '_blank', 'noopener,noreferrer');
}
