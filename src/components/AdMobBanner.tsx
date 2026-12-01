'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AdConfig,
  getCachedAdConfig,
  fetchAdConfig,
  subscribeToAdConfig,
  getActiveCustomBanners,
  trackCustomBannerEvent,
  isValidHttpUrl,
} from '@/services/adConfigService';

interface AdMobBannerProps {
  adSlot?: string;
  adClient?: string;
  className?: string;
  isFixed?: boolean;
}

// Module-level state so native AdMob initializes and shows cleanly across route changes
let nativeAdMobInitialized = false;
let nativeBannerVisible = false;
let currentNativeBannerHeight = 0;

export const AdMobBanner: React.FC<AdMobBannerProps> = ({
  adSlot = process.env.NEXT_PUBLIC_ADMOB_BANNER_ID || '6540085043',
  adClient = process.env.NEXT_PUBLIC_ADMOB_CLIENT_ID || 'ca-pub-8589300527808447',
  className = '',
  isFixed = false,
}) => {
  const adRef = useRef<HTMLModElement | null>(null);
  const customFooterRef = useRef<HTMLElement | null>(null);
  const isPushed = useRef(false);

  const [adConfig, setAdConfig] = useState<AdConfig>(() => getCachedAdConfig());
  const [failedBannerIds, setFailedBannerIds] = useState<Record<string, boolean>>({});
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [customBannerHeight, setCustomBannerHeight] = useState(0);
  const [isAdLoaded, setIsAdLoaded] = useState(false);
  const [isNativeApp, setIsNativeApp] = useState(false);
  const [nativeBannerHeight, setNativeBannerHeight] = useState(currentNativeBannerHeight);

  // Sync remote AdConfig on mount, focus, and via Supabase Realtime
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;

    const syncConfig = async () => {
      const latest = await fetchAdConfig();
      if (active) {
        setAdConfig(latest);
        setFailedBannerIds({});
      }
    };

    syncConfig();
    const unsubscribe = subscribeToAdConfig((updated) => {
      if (active) {
        setAdConfig(updated);
        setFailedBannerIds({});
      }
    });

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncConfig();
      }
    };

    window.addEventListener('focus', syncConfig);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener('focus', syncConfig);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Filter valid active banners (excluding any whose image failed to load)
  const playableBanners = useMemo(() => {
    return getActiveCustomBanners(adConfig).filter((b) => !failedBannerIds[b.id]);
  }, [adConfig, failedBannerIds]);

  const effectiveMode: 'custom' | 'admob' | 'none' =
    playableBanners.length > 0
      ? 'custom'
      : adConfig.admobEnabled
      ? 'admob'
      : 'none';

  // Pick a random starting banner whenever the playable banner list changes
  useEffect(() => {
    if (playableBanners.length === 0) {
      setActiveIndex(0);
      return;
    }
    setActiveIndex(Math.floor(Math.random() * playableBanners.length));
  }, [playableBanners.length, adConfig.updatedAt]);

  // Auto-rotate randomly every ~15 seconds (configurable) when multiple banners are active
  useEffect(() => {
    if (effectiveMode !== 'custom' || playableBanners.length <= 1) return;

    const intervalMs = Math.max(5, adConfig.rotationIntervalSec || 15) * 1000;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        if (playableBanners.length <= 1) return 0;
        let next = Math.floor(Math.random() * playableBanners.length);
        if (next === prev) {
          next = (prev + 1) % playableBanners.length;
        }
        return next;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [effectiveMode, playableBanners.length, adConfig.rotationIntervalSec]);

  const currentCustomBanner =
    playableBanners.length > 0
      ? playableBanners[activeIndex % playableBanners.length]
      : null;

  // Measure custom footer height dynamically so content above never gets overlapped
  useEffect(() => {
    if (effectiveMode !== 'custom' || !isFixed || !customFooterRef.current) {
      setCustomBannerHeight(0);
      return;
    }

    const el = customFooterRef.current;
    const updateHeight = () => {
      setCustomBannerHeight(el.offsetHeight || 0);
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);

    return () => observer.disconnect();
  }, [effectiveMode, isFixed, currentCustomBanner?.id, currentCustomBanner?.imageUrl]);

  // Handle Native AdMob & Web AdSense lifecycle according to effectiveMode
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let cancelled = false;
    let observer: MutationObserver | null = null;
    let interval: ReturnType<typeof setInterval> | null = null;
    let timeout: ReturnType<typeof setTimeout> | null = null;
    let sizeListenerHandle: { remove: () => Promise<void> } | null = null;
    let failListenerHandle: { remove: () => Promise<void> } | null = null;

    const syncAds = async () => {
      let nativePlatform = false;
      try {
        const { Capacitor } = await import('@capacitor/core');
        nativePlatform = Capacitor.isNativePlatform();
      } catch {
        nativePlatform = false;
      }

      if (cancelled) return;
      setIsNativeApp(nativePlatform);

      // 1. Native Android / iOS AdMob handling
      if (nativePlatform) {
        if (!isFixed) return;

        try {
          const {
            AdMob,
            BannerAdSize,
            BannerAdPosition,
            BannerAdPluginEvents,
          } = await import('@capacitor-community/admob');

          if (cancelled) return;

          if (effectiveMode !== 'admob') {
            if (nativeBannerVisible) {
              nativeBannerVisible = false;
              currentNativeBannerHeight = 0;
              setNativeBannerHeight(0);
              await AdMob.removeBanner().catch(() => AdMob.hideBanner().catch(() => {}));
            } else {
              currentNativeBannerHeight = 0;
              setNativeBannerHeight(0);
            }
            return;
          }

          sizeListenerHandle = await AdMob.addListener(
            BannerAdPluginEvents.SizeChanged,
            (size) => {
              const height = size?.height || 0;
              currentNativeBannerHeight = height;
              if (!cancelled) {
                setNativeBannerHeight(height);
              }
            }
          );

          failListenerHandle = await AdMob.addListener(
            BannerAdPluginEvents.FailedToLoad,
            () => {
              currentNativeBannerHeight = 0;
              if (!cancelled) {
                setNativeBannerHeight(0);
              }
            }
          );

          if (!nativeAdMobInitialized) {
            nativeAdMobInitialized = true;
            await AdMob.initialize({
              initializeForTesting: false,
            });
          }

          if (!nativeBannerVisible) {
            nativeBannerVisible = true;
            const androidBannerId =
              process.env.NEXT_PUBLIC_ADMOB_ANDROID_BANNER_ID ||
              'ca-app-pub-6966911553012275/9530807325';

            await AdMob.showBanner({
              adId: androidBannerId,
              adSize: BannerAdSize.BANNER,
              position: BannerAdPosition.BOTTOM_CENTER,
              margin: 0,
              isTesting: false,
            });
          }
        } catch (err) {
          console.warn('[AdMobBanner] Native AdMob sync skipped:', err);
        }
        return;
      }

      // 2. Web browser AdSense handling (only when mode === 'admob')
      if (effectiveMode !== 'admob') {
        setIsAdLoaded(false);
        return;
      }

      const checkAdFilled = (): boolean => {
        const el = adRef.current;
        if (!el) return false;

        const adStatus = el.getAttribute('data-ad-status');
        if (adStatus === 'filled') return true;
        if (adStatus === 'unfilled') return false;

        const iframe = el.querySelector('iframe');
        if (
          iframe &&
          iframe.clientHeight > 10 &&
          iframe.style.display !== 'none' &&
          iframe.style.visibility !== 'hidden'
        ) {
          return true;
        }

        return false;
      };

      const loadScript = () => {
        const existingScript = document.querySelector(
          `script[src*="pagead2.googlesyndication.com"]`
        );

        if (!existingScript) {
          const script = document.createElement('script');
          script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adClient}`;
          script.async = true;
          script.crossOrigin = 'anonymous';
          script.onerror = () => {
            if (!cancelled) setIsAdLoaded(false);
          };
          document.head.appendChild(script);
        }
      };

      if ('requestIdleCallback' in window) {
        (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback(
          loadScript,
          { timeout: 2000 }
        );
      } else {
        setTimeout(loadScript, 1000);
      }

      try {
        if (!isPushed.current && adRef.current) {
          // @ts-expect-error Google adsbygoogle window global
          (window.adsbygoogle = window.adsbygoogle || []).push({});
          isPushed.current = true;
        }
      } catch (e) {
        console.warn('[AdMobBanner] Ad push skipped or blocked by client:', e);
        if (!cancelled) setIsAdLoaded(false);
      }

      if (adRef.current) {
        observer = new MutationObserver(() => {
          if (!cancelled) setIsAdLoaded(checkAdFilled());
        });

        observer.observe(adRef.current, {
          attributes: true,
          attributeFilter: ['data-ad-status', 'data-adsbygoogle-status'],
          childList: true,
          subtree: true,
        });
      }

      interval = setInterval(() => {
        const isFilled = checkAdFilled();
        if (isFilled) {
          if (!cancelled) setIsAdLoaded(true);
          if (interval) clearInterval(interval);
        } else if (adRef.current?.getAttribute('data-ad-status') === 'unfilled') {
          if (!cancelled) setIsAdLoaded(false);
          if (interval) clearInterval(interval);
        }
      }, 400);

      timeout = setTimeout(() => {
        if (interval) clearInterval(interval);
        if (!checkAdFilled() && !cancelled) {
          setIsAdLoaded(false);
        }
      }, 6000);
    };

    syncAds();

    return () => {
      cancelled = true;
      if (observer) observer.disconnect();
      if (interval) clearInterval(interval);
      if (timeout) clearTimeout(timeout);
      sizeListenerHandle?.remove().catch(() => {});
      failListenerHandle?.remove().catch(() => {});
    };
  }, [adClient, adSlot, isFixed, effectiveMode]);

  const handleCustomBannerLoad = (bannerId: string) => {
    try {
      const impKey = `lazy_pu_banner_imp_${bannerId}`;
      if (typeof sessionStorage !== 'undefined' && !sessionStorage.getItem(impKey)) {
        sessionStorage.setItem(impKey, '1');
        trackCustomBannerEvent(bannerId, 'impression');
      }
    } catch {
      // Ignore sessionStorage errors
    }
  };

  const handleCustomBannerClick = async () => {
    if (!currentCustomBanner) return;
    const dest = currentCustomBanner.destinationUrl;
    if (!isValidHttpUrl(dest)) return;

    trackCustomBannerEvent(currentCustomBanner.id, 'click');

    try {
      const { Capacitor } = await import('@capacitor/core');
      if (Capacitor.isNativePlatform()) {
        window.open(dest, '_system');
        return;
      }
    } catch {
      // Fallback to standard browser tab
    }
    window.open(dest, '_blank', 'noopener,noreferrer');
  };

  // Priority 3: Both disabled -> hide advertisement container & reserved space completely
  if (effectiveMode === 'none') {
    return null;
  }

  // Priority 1: Custom Rotating Banner Advertisement
  if (effectiveMode === 'custom' && currentCustomBanner) {
    if (!isFixed) {
      return null;
    }

    return (
      <>
        {customBannerHeight > 0 && (
          <div
            aria-hidden="true"
            style={{ height: `${customBannerHeight}px` }}
            className="w-full shrink-0 pointer-events-none"
          />
        )}
        <aside
          ref={customFooterRef}
          aria-label="Sponsored Banner"
          className={`fixed bottom-0 inset-x-0 z-30 w-full bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(10,37,88,0.08)] px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex flex-col items-center justify-center transition-opacity duration-300 ${className}`}
        >
          <button
            key={currentCustomBanner.id}
            type="button"
            onClick={handleCustomBannerClick}
            className="w-full max-w-[468px] flex flex-col items-center justify-center cursor-pointer active:scale-[0.99] transition focus:outline-hidden animate-in fade-in duration-300"
          >
            <img
              src={currentCustomBanner.imageUrl}
              alt={currentCustomBanner.title || 'Sponsored Promotion'}
              onLoad={() => handleCustomBannerLoad(currentCustomBanner.id)}
              onError={() =>
                setFailedBannerIds((prev) => ({
                  ...prev,
                  [currentCustomBanner.id]: true,
                }))
              }
              className="w-full h-auto max-h-[76px] object-contain rounded-lg"
            />
          </button>
        </aside>
      </>
    );
  }

  // Priority 2: Native Android/iOS AdMob SDK spacer (only when loaded)
  if (isNativeApp) {
    if (!isFixed || nativeBannerHeight <= 0) {
      return null;
    }
    return (
      <div
        aria-hidden="true"
        style={{ height: `${nativeBannerHeight}px` }}
        className="w-full shrink-0 pointer-events-none"
      />
    );
  }

  // Priority 2 (Web fallback): Google AdSense banner
  if (isFixed) {
    return (
      <aside
        aria-label="Advertisement Banner"
        className={`transition-all duration-300 ${
          isAdLoaded
            ? `fixed bottom-0 inset-x-0 z-30 w-full h-[62px] max-h-[62px] min-h-[62px] bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(10,37,88,0.06)] px-2 flex flex-col items-center justify-center overflow-hidden pointer-events-auto ${className}`
            : 'fixed -bottom-[9999px] left-0 z-[-1] opacity-0 pointer-events-none h-0 max-h-0 overflow-hidden'
        }`}
      >
        <div className="w-full max-w-[468px] h-[54px] max-h-[54px] flex flex-col items-center justify-center overflow-hidden">
          <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-0.5 select-none">
            Advertisement
          </span>
          <div className="w-full h-[50px] max-h-[50px] min-h-[50px] flex items-center justify-center overflow-hidden">
            <ins
              ref={adRef}
              className="adsbygoogle"
              style={{
                display: 'inline-block',
                width: '320px',
                maxWidth: '100%',
                height: '50px',
                maxHeight: '50px',
              }}
              data-ad-client={adClient}
              data-ad-slot={adSlot}
              data-ad-format="horizontal"
              data-full-width-responsive="false"
            />
          </div>
        </div>
      </aside>
    );
  }

  return (
    <div
      className={`transition-all duration-300 ${
        isAdLoaded
          ? `w-full flex flex-col items-center justify-center my-2 ${className}`
          : 'hidden h-0 opacity-0 pointer-events-none overflow-hidden'
      }`}
    >
      <div className="w-full max-w-[340px] sm:max-w-[468px] h-[64px] max-h-[64px] rounded-2xl bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(10,37,88,0.04)] p-1 flex flex-col items-center justify-center overflow-hidden">
        <span className="text-[8px] font-semibold text-slate-400 uppercase tracking-widest mb-0.5 select-none">
          Advertisement
        </span>
        <div className="w-full h-[50px] max-h-[50px] min-h-[50px] flex items-center justify-center overflow-hidden">
          <ins
            ref={adRef}
            className="adsbygoogle"
            style={{
              display: 'inline-block',
              width: '320px',
              maxWidth: '100%',
              height: '50px',
              maxHeight: '50px',
            }}
            data-ad-client={adClient}
            data-ad-slot={adSlot}
            data-ad-format="horizontal"
            data-full-width-responsive="false"
          />
        </div>
      </div>
    </div>
  );
};
