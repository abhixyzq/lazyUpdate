'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Megaphone,
  ImagePlus,
  Trash2,
  RefreshCw,
  ExternalLink,
  Check,
  AlertCircle,
  Eye,
  MousePointerClick,
  Calendar,
  Upload,
} from 'lucide-react';
import {
  AdConfig,
  DEFAULT_AD_CONFIG,
  fetchAdConfig,
  saveAdConfig,
  uploadCustomBannerImage,
  deleteCustomBannerImage,
  isValidHttpUrl,
  isWithinSchedule,
  resolveActiveAdMode,
} from '@/services/adConfigService';

interface AdManagementSectionProps {
  showToast: (type: 'success' | 'error', msg: string) => void;
}

export const AdManagementSection: React.FC<AdManagementSectionProps> = ({ showToast }) => {
  const [config, setConfig] = useState<AdConfig>(DEFAULT_AD_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [urlError, setUrlError] = useState('');
  const [previewError, setPreviewError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadConfig = async () => {
    setIsLoading(true);
    const latest = await fetchAdConfig();
    setConfig(latest);
    setPreviewError(false);
    setIsLoading(false);
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploading(true);
    const oldStoragePath = config.customBanner.storagePath;
    const res = await uploadCustomBannerImage(file);
    setIsUploading(false);

    if (res.error || !res.url) {
      showToast('error', res.error || 'Failed to upload banner image.');
      return;
    }

    if (oldStoragePath && oldStoragePath !== res.storagePath) {
      await deleteCustomBannerImage(oldStoragePath);
    }

    setPreviewError(false);
    setConfig((prev) => ({
      ...prev,
      customBanner: {
        ...prev.customBanner,
        imageUrl: res.url,
        storagePath: res.storagePath || '',
      },
    }));
    showToast(
      'success',
      res.usedFallback
        ? 'Banner optimized & ready! Click "Save & Publish" to push live.'
        : 'Banner uploaded! Click "Save & Publish" to push live.'
    );
  };

  const handleDeleteBanner = async () => {
    if (config.customBanner.storagePath) {
      await deleteCustomBannerImage(config.customBanner.storagePath);
    }
    setPreviewError(false);
    setConfig((prev) => ({
      ...prev,
      customBanner: {
        ...prev.customBanner,
        enabled: false,
        imageUrl: '',
        storagePath: '',
      },
    }));
    showToast('success', 'Custom banner removed. Click "Save & Publish" to apply.');
  };

  const handleSaveAndPublish = async () => {
    const dest = config.customBanner.destinationUrl.trim();
    if (config.customBanner.enabled) {
      if (!config.customBanner.imageUrl) {
        showToast('error', 'Please upload a custom banner image before enabling.');
        return;
      }
      if (!isValidHttpUrl(dest)) {
        setUrlError('Please enter a valid HTTP or HTTPS destination URL.');
        showToast('error', 'Invalid destination URL. Must start with http:// or https://');
        return;
      }
    } else if (dest && !isValidHttpUrl(dest)) {
      setUrlError('Destination URL must start with http:// or https://');
      return;
    }

    setUrlError('');
    setIsSaving(true);
    setSavedSuccess(false);

    const res = await saveAdConfig(config);
    setIsSaving(false);

    if (res.success) {
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
      showToast('success', 'Ad configuration published live to all users!');
    } else {
      showToast('error', res.error || 'Failed to publish ad settings.');
    }
  };

  const activeMode = resolveActiveAdMode(config);
  const scheduleInfo = isWithinSchedule(
    config.customBanner.startDate,
    config.customBanner.expiryDate
  );

  const bannerStatusBadge = !config.customBanner.enabled
    ? { label: 'Disabled', cls: 'bg-slate-100 text-slate-600' }
    : !config.customBanner.imageUrl || !isValidHttpUrl(config.customBanner.destinationUrl)
    ? { label: 'Incomplete', cls: 'bg-amber-100 text-amber-800' }
    : scheduleInfo.status === 'scheduled'
    ? { label: 'Scheduled', cls: 'bg-blue-100 text-blue-800' }
    : scheduleInfo.status === 'expired'
    ? { label: 'Expired', cls: 'bg-rose-100 text-rose-700' }
    : { label: 'Enabled', cls: 'bg-emerald-100 text-emerald-700' };

  const ctr =
    config.customBanner.impressions > 0
      ? ((config.customBanner.clicks / config.customBanner.impressions) * 100).toFixed(1)
      : '0.0';

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs font-semibold text-slate-500">
        Loading Ad Management settings...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Ad Management Card */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0a2558]">
              <Megaphone className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">Ad Management</h2>
              <p className="text-xs text-slate-500">
                Manage and control app advertisements
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                activeMode === 'custom'
                  ? 'bg-emerald-100 text-emerald-800'
                  : activeMode === 'admob'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {activeMode === 'custom'
                ? 'Active: Custom Banner'
                : activeMode === 'admob'
                ? 'Active: AdMob Banner'
                : 'Active: All Ads Hidden'}
            </span>
            <button
              type="button"
              onClick={loadConfig}
              title="Refresh Stats"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Toggle 1: AdMob Ads */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">AdMob Ads</h3>
            <p className="text-xs text-slate-500">
              Enable or disable AdMob advertisements remotely
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.admobEnabled}
            onClick={() =>
              setConfig((prev) => ({ ...prev, admobEnabled: !prev.admobEnabled }))
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              config.admobEnabled ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-5.5 w-5.5 transform rounded-full bg-white shadow-xs transition-transform ${
                config.admobEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Toggle 2: Custom Banner Ad */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Custom Banner Ad</h3>
            <p className="text-xs text-slate-500">
              Display your own promotional banner (overrides AdMob when active)
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.customBanner.enabled}
            onClick={() =>
              setConfig((prev) => ({
                ...prev,
                customBanner: {
                  ...prev.customBanner,
                  enabled: !prev.customBanner.enabled,
                },
              }))
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              config.customBanner.enabled ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-5.5 w-5.5 transform rounded-full bg-white shadow-xs transition-transform ${
                config.customBanner.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Upload / Preview Custom Banner Image */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileSelect}
          className="hidden"
        />

        {!config.customBanner.imageUrl ? (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="w-full rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#0a2558] hover:bg-slate-50/70 p-7 text-center transition cursor-pointer flex flex-col items-center justify-center gap-1.5"
          >
            <ImagePlus className="h-8 w-8 text-slate-500 mb-1" />
            <span className="text-sm font-bold text-slate-900">
              {isUploading ? 'Uploading Banner...' : 'Upload Banner Image'}
            </span>
            <span className="text-xs text-slate-500">PNG, JPG or WebP</span>
            <span className="text-xs text-slate-400">Recommended ratio: 6:1</span>
          </button>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Banner Preview (Footer View)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition cursor-pointer"
                >
                  <Upload className="h-3 w-3" />
                  <span>{isUploading ? 'Uploading...' : 'Replace'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteBanner}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-700 transition cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Delete</span>
                </button>
              </div>
            </div>

            {previewError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-xs text-rose-700">
                Unable to load banner image preview. Please upload again.
              </div>
            ) : (
              <div className="mx-auto max-w-[468px] rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
                <img
                  src={config.customBanner.imageUrl}
                  alt="Custom Banner Preview"
                  onError={() => setPreviewError(true)}
                  className="w-full h-auto max-h-[84px] object-contain rounded-lg mx-auto"
                />
              </div>
            )}
          </div>
        )}

        {/* Destination URL */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800">
            Destination URL
          </label>
          <div className="relative">
            <input
              type="url"
              value={config.customBanner.destinationUrl}
              onChange={(e) => {
                setUrlError('');
                setConfig((prev) => ({
                  ...prev,
                  customBanner: {
                    ...prev.customBanner,
                    destinationUrl: e.target.value,
                  },
                }));
              }}
              placeholder="https://example.com"
              className={`w-full rounded-2xl border bg-slate-50/60 px-4 py-2.5 pr-10 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden transition ${
                urlError ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-[#0a2558]'
              }`}
            />
            {isValidHttpUrl(config.customBanner.destinationUrl) && (
              <a
                href={config.customBanner.destinationUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Test Destination URL"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0a2558]"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
          {urlError && (
            <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{urlError}</span>
            </p>
          )}
        </div>

        {/* Optional Start & Expiry Dates */}
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-slate-700 mb-1">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>Start Date (Optional)</span>
            </label>
            <input
              type="date"
              value={config.customBanner.startDate || ''}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  customBanner: {
                    ...prev.customBanner,
                    startDate: e.target.value,
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0a2558] focus:outline-hidden"
            />
          </div>
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-slate-700 mb-1">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>Expiry Date (Optional)</span>
            </label>
            <input
              type="date"
              value={config.customBanner.expiryDate || ''}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  customBanner: {
                    ...prev.customBanner,
                    expiryDate: e.target.value,
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0a2558] focus:outline-hidden"
            />
          </div>
        </div>

        {/* Banner Status & Counters */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="text-xs font-semibold text-slate-600">Banner status</span>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${bannerStatusBadge.cls}`}>
            {bannerStatusBadge.label}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
              <Eye className="h-3.5 w-3.5 text-blue-600" />
              <span>Impressions</span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {config.customBanner.impressions.toLocaleString()}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
              <MousePointerClick className="h-3.5 w-3.5 text-emerald-600" />
              <span>Clicks</span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {config.customBanner.clicks.toLocaleString()}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="text-[10px] font-bold uppercase text-slate-500">CTR</div>
            <div className="text-lg font-black text-slate-900 mt-1">{ctr}%</div>
          </div>
        </div>

        {/* Save & Publish CTA */}
        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={handleSaveAndPublish}
            disabled={isSaving || isUploading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0a2558] hover:bg-[#071b40] disabled:opacity-50 px-6 py-3 text-xs font-black text-white shadow-xs active:scale-98 transition cursor-pointer"
          >
            {isSaving ? (
              'Publishing...'
            ) : savedSuccess ? (
              <>
                <Check className="h-4 w-4 text-[#fde047]" />
                <span>Published Live!</span>
              </>
            ) : (
              <span>Save &amp; Publish</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
