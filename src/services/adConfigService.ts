'use client';

import { supabase } from '@/lib/supabase';

export interface CustomBannerItem {
  id: string;
  title?: string;
  enabled: boolean;
  imageUrl: string;
  storagePath?: string;
  destinationUrl: string;
  startDate?: string; // YYYY-MM-DD
  expiryDate?: string; // YYYY-MM-DD
  impressions: number;
  clicks: number;
}

export interface AdConfig {
  admobEnabled: boolean;
  customBannerEnabled: boolean;
  rotationIntervalSec: number;
  customBanners: CustomBannerItem[];
  // Legacy single-banner field kept optional for backward compatibility
  customBanner?: Omit<CustomBannerItem, 'id'>;
  updatedAt: string;
}

export type ActiveAdMode = 'custom' | 'admob' | 'none';

const AD_CONFIG_SETTING_KEY = 'ad_config';
const AD_CONFIG_CACHE_KEY = 'lazy_pu_ad_config_v2';
const STORAGE_BUCKET = 'ad-banners';

export const DEFAULT_AD_CONFIG: AdConfig = {
  admobEnabled: true,
  customBannerEnabled: false,
  rotationIntervalSec: 15,
  customBanners: [],
  updatedAt: new Date(0).toISOString(),
};

export function createEmptyBanner(): CustomBannerItem {
  return {
    id: `banner_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: '',
    enabled: true,
    imageUrl: '',
    storagePath: '',
    destinationUrl: '',
    startDate: '',
    expiryDate: '',
    impressions: 0,
    clicks: 0,
  };
}

/**
 * Validates that a destination URL is strictly HTTP or HTTPS.
 */
export function isValidHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Checks whether optional start/expiry dates are currently active (local calendar date).
 */
export function isWithinSchedule(startDate?: string, expiryDate?: string): {
  active: boolean;
  status: 'active' | 'scheduled' | 'expired';
} {
  const today = new Date().toISOString().slice(0, 10);
  if (startDate && startDate.trim() && today < startDate.trim()) {
    return { active: false, status: 'scheduled' };
  }
  if (expiryDate && expiryDate.trim() && today > expiryDate.trim()) {
    return { active: false, status: 'expired' };
  }
  return { active: true, status: 'active' };
}

/**
 * Returns all custom banners that are enabled, valid, and within their active schedule.
 */
export function getActiveCustomBanners(config: AdConfig): CustomBannerItem[] {
  if (!config.customBannerEnabled) return [];
  return (config.customBanners || []).filter((banner) => {
    const hasImage = Boolean(banner.imageUrl?.trim());
    const validUrl = isValidHttpUrl(banner.destinationUrl || '');
    const schedule = isWithinSchedule(banner.startDate, banner.expiryDate);
    return banner.enabled && hasImage && validUrl && schedule.active;
  });
}

/**
 * Resolves ad display priority:
 * 1. Custom Banners (if master toggle enabled & at least 1 valid active banner exists)
 * 2. AdMob (if enabled)
 * 3. None (hide all ad containers & reserved space)
 */
export function resolveActiveAdMode(config: AdConfig): ActiveAdMode {
  if (getActiveCustomBanners(config).length > 0) {
    return 'custom';
  }
  if (config.admobEnabled) {
    return 'admob';
  }
  return 'none';
}

function normalizeBanner(b: Partial<CustomBannerItem>, idx: number): CustomBannerItem {
  return {
    id: b.id || `banner_legacy_${idx}`,
    title: b.title || '',
    enabled: typeof b.enabled === 'boolean' ? b.enabled : true,
    imageUrl: b.imageUrl || '',
    storagePath: b.storagePath || '',
    destinationUrl: b.destinationUrl || '',
    startDate: b.startDate || '',
    expiryDate: b.expiryDate || '',
    impressions: Number(b.impressions) || 0,
    clicks: Number(b.clicks) || 0,
  };
}

function normalizeAdConfig(raw: Partial<AdConfig> | null | undefined): AdConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_AD_CONFIG;

  let banners: CustomBannerItem[] = [];
  if (Array.isArray(raw.customBanners)) {
    banners = raw.customBanners.map((b, i) => normalizeBanner(b, i));
  } else if (raw.customBanner && (raw.customBanner.imageUrl || raw.customBanner.destinationUrl)) {
    // Auto-migrate legacy single customBanner into array
    banners = [normalizeBanner(raw.customBanner, 0)];
  }

  const masterCustomEnabled =
    typeof raw.customBannerEnabled === 'boolean'
      ? raw.customBannerEnabled
      : Boolean(raw.customBanner?.enabled);

  return {
    admobEnabled: typeof raw.admobEnabled === 'boolean' ? raw.admobEnabled : true,
    customBannerEnabled: masterCustomEnabled,
    rotationIntervalSec: Math.max(5, Number(raw.rotationIntervalSec) || 15),
    customBanners: banners,
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export function getCachedAdConfig(): AdConfig {
  if (typeof window === 'undefined') return DEFAULT_AD_CONFIG;
  try {
    const raw = localStorage.getItem(AD_CONFIG_CACHE_KEY);
    if (raw) {
      return normalizeAdConfig(JSON.parse(raw));
    }
  } catch {
    // Ignore cache parse failure
  }
  return DEFAULT_AD_CONFIG;
}

function cacheAdConfig(config: AdConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(AD_CONFIG_CACHE_KEY, JSON.stringify(config));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Fetches latest AdConfig from Supabase `app_settings` with localStorage fallback when offline.
 */
export async function fetchAdConfig(): Promise<AdConfig> {
  if (!supabase) return getCachedAdConfig();
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', AD_CONFIG_SETTING_KEY)
      .single();

    if (!error && data?.value) {
      const normalized = normalizeAdConfig(data.value);
      cacheAdConfig(normalized);
      return normalized;
    }
  } catch {
    // Fallback to cached config when offline
  }
  return getCachedAdConfig();
}

/**
 * Admin-only: Saves and publishes updated AdConfig to Supabase `app_settings`.
 */
export async function saveAdConfig(config: AdConfig): Promise<{ success: boolean; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Database connection unavailable.' };
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData?.session) {
      return { success: false, error: 'Unauthorized: Please sign in as admin.' };
    }

    const payload: AdConfig = {
      admobEnabled: config.admobEnabled,
      customBannerEnabled: config.customBannerEnabled,
      rotationIntervalSec: Math.max(5, Number(config.rotationIntervalSec) || 15),
      customBanners: config.customBanners.map((b) => ({
        ...b,
        title: (b.title || '').trim(),
        destinationUrl: b.destinationUrl.trim(),
      })),
      updatedAt: new Date().toISOString(),
    };

    const { error } = await supabase.from('app_settings').upsert({
      key: AD_CONFIG_SETTING_KEY,
      value: payload,
      updated_at: payload.updatedAt,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    cacheAdConfig(payload);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ad-config-updated', { detail: payload }));
    }
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to save ad configuration.',
    };
  }
}

/**
 * Compresses an uploaded image file cleanly while keeping aspect ratio,
 * and uploads to Supabase Storage (with compressed Data URL fallback if bucket is unavailable).
 */
export async function uploadCustomBannerImage(file: File): Promise<{
  url: string;
  storagePath?: string;
  usedFallback?: boolean;
  error?: string;
}> {
  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    return { url: '', error: 'Only PNG, JPG, or WebP images are supported.' };
  }

  if (file.size > 5 * 1024 * 1024) {
    return { url: '', error: 'Image size must be under 5 MB.' };
  }

  const processedBlob = await compressBannerToBlob(file);

  if (supabase) {
    try {
      const ext =
        processedBlob.type === 'image/png'
          ? 'png'
          : processedBlob.type === 'image/webp'
          ? 'webp'
          : 'jpg';
      const filePath = `banners/banner-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, processedBlob, {
          contentType: processedBlob.type,
          upsert: true,
        });

      if (!uploadError) {
        const { data: urlData } = supabase.storage
          .from(STORAGE_BUCKET)
          .getPublicUrl(filePath);
        if (urlData?.publicUrl) {
          return { url: urlData.publicUrl, storagePath: filePath };
        }
      }
    } catch {
      // Fall back to embedded optimized data URL if storage bucket isn't provisioned yet
    }
  }

  const dataUrl = await blobToDataUrl(processedBlob);
  return { url: dataUrl, usedFallback: true };
}

export async function deleteCustomBannerImage(storagePath?: string): Promise<void> {
  if (!supabase || !storagePath) return;
  try {
    await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
  } catch {
    // Ignore storage cleanup failures
  }
}

/**
 * Increments impression or click counter for a specific custom banner ID.
 */
export async function trackCustomBannerEvent(
  bannerId: string,
  type: 'impression' | 'click'
): Promise<void> {
  if (!supabase || !bannerId) return;
  try {
    const current = await fetchAdConfig();
    if (!current.customBannerEnabled) return;

    let changed = false;
    const updatedBanners = current.customBanners.map((b) => {
      if (b.id !== bannerId) return b;
      changed = true;
      return {
        ...b,
        impressions: type === 'impression' ? b.impressions + 1 : b.impressions,
        clicks: type === 'click' ? b.clicks + 1 : b.clicks,
      };
    });

    if (!changed) return;

    const updated: AdConfig = {
      ...current,
      customBanners: updatedBanners,
    };

    await supabase.from('app_settings').upsert({
      key: AD_CONFIG_SETTING_KEY,
      value: updated,
      updated_at: new Date().toISOString(),
    });
    cacheAdConfig(updated);
  } catch {
    // Non-fatal analytics failure
  }
}

/**
 * Subscribes to real-time AdConfig updates from Supabase + local window events.
 */
export function subscribeToAdConfig(onChange: (config: AdConfig) => void): () => void {
  const handleLocalEvent = (e: Event) => {
    const detail = (e as CustomEvent<AdConfig>)?.detail;
    if (detail) onChange(normalizeAdConfig(detail));
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('ad-config-updated', handleLocalEvent);
  }

  let channelUnsub: (() => void) | null = null;
  if (supabase) {
    try {
      const channel = supabase
        .channel('ad_config_changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'app_settings',
            filter: `key=eq.${AD_CONFIG_SETTING_KEY}`,
          },
          (payload: { new?: { value?: Partial<AdConfig> } }) => {
            if (payload?.new?.value) {
              const normalized = normalizeAdConfig(payload.new.value);
              cacheAdConfig(normalized);
              onChange(normalized);
            }
          }
        )
        .subscribe();

      channelUnsub = () => {
        channel.unsubscribe().catch(() => {});
      };
    } catch {
      // Realtime optional
    }
  }

  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('ad-config-updated', handleLocalEvent);
    }
    channelUnsub?.();
  };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(blob);
  });
}

function compressBannerToBlob(file: File): Promise<Blob> {
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxW = 1200;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const targetW = Math.round(img.width * scale);
      const targetH = Math.round(img.height * scale);

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const outputMime = file.type === 'image/png' ? 'image/webp' : file.type;
      canvas.toBlob((blob) => resolve(blob || file), outputMime, 0.86);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}
