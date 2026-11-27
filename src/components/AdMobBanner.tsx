'use client';

import React, { useEffect, useRef, useState } from 'react';

interface AdMobBannerProps {
  adSlot?: string;
  adClient?: string;
  className?: string;
  isFixed?: boolean;
}

// Module-level state so native AdMob initializes and shows once across route changes
let nativeAdMobInitialized = false;
let nativeBannerRequested = false;
let currentNativeBannerHeight = 0;

export const AdMobBanner: React.FC<AdMobBannerProps> = ({
  adSlot = process.env.NEXT_PUBLIC_ADMOB_BANNER_ID || '6540085043',
  adClient = process.env.NEXT_PUBLIC_ADMOB_CLIENT_ID || 'ca-pub-8589300527808447',
  className = '',
  isFixed = false,
}) => {
  const adRef = useRef<HTMLModElement | null>(null);
  const isPushed = useRef(false);
  const [isAdLoaded, setIsAdLoaded] = useState(false);
  const [isNativeApp, setIsNativeApp] = useState(false);
  const [nativeBannerHeight, setNativeBannerHeight] = useState(currentNativeBannerHeight);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let cancelled = false;
    let observer: MutationObserver | null = null;
    let interval: ReturnType<typeof setInterval> | null = null;
    let timeout: ReturnType<typeof setTimeout> | null = null;
    let sizeListenerHandle: { remove: () => Promise<void> } | null = null;
    let failListenerHandle: { remove: () => Promise<void> } | null = null;

    const initAds = async () => {
      let nativePlatform = false;
      try {
        const { Capacitor } = await import('@capacitor/core');
        nativePlatform = Capacitor.isNativePlatform();
      } catch {
        nativePlatform = false;
      }

      if (cancelled) return;
      setIsNativeApp(nativePlatform);

      // 1. Native Android / iOS: Use Capacitor AdMob SDK for thin bottom banner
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

          if (!nativeBannerRequested) {
            nativeBannerRequested = true;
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
          console.warn('[AdMobBanner] Native AdMob init skipped:', err);
        }
        return;
      }

      // 2. Web browser fallback: Google AdSense banner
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

    initAds();

    return () => {
      cancelled = true;
      if (observer) observer.disconnect();
      if (interval) clearInterval(interval);
      if (timeout) clearTimeout(timeout);
      sizeListenerHandle?.remove().catch(() => {});
      failListenerHandle?.remove().catch(() => {});
    };
  }, [adClient, adSlot, isFixed]);

  // On native Android/iOS, AdMob renders natively at the bottom; reserve exact height only when loaded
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
