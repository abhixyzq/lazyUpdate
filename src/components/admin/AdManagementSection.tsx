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
  Plus,
  Clock,
} from 'lucide-react';
import {
  AdConfig,
  CustomBannerItem,
  DEFAULT_AD_CONFIG,
  createEmptyBanner,
  fetchAdConfig,
  saveAdConfig,
  uploadCustomBannerImage,
  deleteCustomBannerImage,
  isValidHttpUrl,
  isWithinSchedule,
  getActiveCustomBanners,
  resolveActiveAdMode,
} from '@/services/adConfigService';

interface AdManagementSectionProps {
  showToast: (type: 'success' | 'error', msg: string) => void;
}

export const AdManagementSection: React.FC<AdManagementSectionProps> = ({ showToast }) => {
  const [config, setConfig] = useState<AdConfig>(DEFAULT_AD_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [uploadingBannerId, setUploadingBannerId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [urlErrors, setUrlErrors] = useState<Record<string, string>>({});
  const [previewErrors, setPreviewErrors] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const targetBannerIdRef = useRef<string | null>(null);

  const loadConfig = async () => {
    setIsLoading(true);
    const latest = await fetchAdConfig();
    setConfig(latest);
    setPreviewErrors({});
    setIsLoading(false);
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const triggerUploadForBanner = (bannerId: string | null) => {
    targetBannerIdRef.current = bannerId;
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const targetId = targetBannerIdRef.current;

    // Replacing a specific banner's image
    if (targetId) {
      const file = files[0];
      setUploadingBannerId(targetId);
      const oldPath = config.customBanners.find((b) => b.id === targetId)?.storagePath;
      const res = await uploadCustomBannerImage(file);
      setUploadingBannerId(null);

      if (res.error || !res.url) {
        showToast('error', res.error || 'Failed to upload banner image.');
        return;
      }

      if (oldPath && oldPath !== res.storagePath) {
        await deleteCustomBannerImage(oldPath);
      }

      setPreviewErrors((prev) => ({ ...prev, [targetId]: false }));
      setConfig((prev) => ({
        ...prev,
        customBanners: prev.customBanners.map((b) =>
          b.id === targetId
            ? { ...b, imageUrl: res.url, storagePath: res.storagePath || '' }
            : b
        ),
      }));
      showToast('success', 'Banner image updated! Click "Save & Publish" to go live.');
      return;
    }

    // Adding one or multiple new banners at once
    setUploadingBannerId('new');
    const newItems: CustomBannerItem[] = [];
    for (const file of files) {
      const res = await uploadCustomBannerImage(file);
      if (res.error || !res.url) {
        showToast('error', `${file.name}: ${res.error || 'Upload failed'}`);
        continue;
      }
      const item = createEmptyBanner();
      item.title = file.name.replace(/\.[^/.]+$/, '').slice(0, 40);
      item.imageUrl = res.url;
      item.storagePath = res.storagePath || '';
      newItems.push(item);
    }
    setUploadingBannerId(null);

    if (newItems.length > 0) {
      setConfig((prev) => ({
        ...prev,
        customBannerEnabled: true,
        customBanners: [...prev.customBanners, ...newItems],
      }));
      showToast(
        'success',
        `${newItems.length} banner(s) added! Add Destination URL(s) and click "Save & Publish".`
      );
    }
  };

  const handleAddEmptyBanner = () => {
    setConfig((prev) => ({
      ...prev,
      customBannerEnabled: true,
      customBanners: [...prev.customBanners, createEmptyBanner()],
    }));
  };

  const handleDeleteBanner = async (bannerId: string) => {
    const target = config.customBanners.find((b) => b.id === bannerId);
    if (target?.storagePath) {
      await deleteCustomBannerImage(target.storagePath);
    }
    setConfig((prev) => ({
      ...prev,
      customBanners: prev.customBanners.filter((b) => b.id !== bannerId),
    }));
    showToast('success', 'Banner removed. Click "Save & Publish" to apply.');
  };

  const updateBannerField = <K extends keyof CustomBannerItem>(
    bannerId: string,
    field: K,
    value: CustomBannerItem[K]
  ) => {
    setConfig((prev) => ({
      ...prev,
      customBanners: prev.customBanners.map((b) =>
        b.id === bannerId ? { ...b, [field]: value } : b
      ),
    }));
  };

  const handleSaveAndPublish = async () => {
    const nextErrors: Record<string, string> = {};

    for (const b of config.customBanners) {
      const dest = b.destinationUrl.trim();
      if (b.enabled && config.customBannerEnabled) {
        if (!b.imageUrl) {
          showToast('error', `Banner "${b.title || 'Untitled'}" is missing an image.`);
          return;
        }
        if (!isValidHttpUrl(dest)) {
          nextErrors[b.id] = 'Enter a valid http:// or https:// URL.';
        }
      } else if (dest && !isValidHttpUrl(dest)) {
        nextErrors[b.id] = 'URL must start with http:// or https://';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setUrlErrors(nextErrors);
      showToast('error', 'Please fix invalid Destination URL(s) before publishing.');
      return;
    }

    setUrlErrors({});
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

  const activeBanners = getActiveCustomBanners(config);
  const activeMode = resolveActiveAdMode(config);

  const totalImpressions = config.customBanners.reduce((sum, b) => sum + (b.impressions || 0), 0);
  const totalClicks = config.customBanners.reduce((sum, b) => sum + (b.clicks || 0), 0);
  const totalCtr =
    totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(1) : '0.0';

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs font-semibold text-slate-500">
        Loading Ad Management settings...
      </div>
    );
  }

  return (
    <div className="space-y-4">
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
                Manage AdMob and rotating custom promotional banners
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
                ? `Active: ${activeBanners.length} Custom Banner${activeBanners.length > 1 ? 's' : ''}`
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

        {/* Toggle 2: Custom Banner Ads + Rotation Speed */}
        <div className="space-y-3 border-b border-slate-100 pb-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Custom Banner Ads</h3>
              <p className="text-xs text-slate-500">
                Add multiple banners — shown randomly &amp; auto-rotated automatically
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={config.customBannerEnabled}
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  customBannerEnabled: !prev.customBannerEnabled,
                }))
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                config.customBannerEnabled ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-5.5 w-5.5 transform rounded-full bg-white shadow-xs transition-transform ${
                  config.customBannerEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Clock className="h-4 w-4 text-[#0a2558]" />
              <span>Auto-Rotation Interval</span>
            </div>
            <div className="flex items-center gap-1.5">
              {[10, 15, 20, 30].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({ ...prev, rotationIntervalSec: sec }))
                  }
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                    config.rotationIntervalSec === sec
                      ? 'bg-[#0a2558] text-white shadow-2xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
              <Eye className="h-3.5 w-3.5 text-blue-600" />
              <span>Total Impressions</span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {totalImpressions.toLocaleString()}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
              <MousePointerClick className="h-3.5 w-3.5 text-emerald-600" />
              <span>Total Clicks</span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {totalClicks.toLocaleString()}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="text-[10px] font-bold uppercase text-slate-500">Avg CTR</div>
            <div className="text-lg font-black text-slate-900 mt-1">{totalCtr}%</div>
          </div>
        </div>

        {/* Hidden Multi-File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple={!targetBannerIdRef.current}
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Quick Multi-Upload Dropzone + Add Empty Slot */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => triggerUploadForBanner(null)}
            disabled={uploadingBannerId === 'new'}
            className="flex-1 rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#0a2558] hover:bg-slate-50/70 p-5 text-center transition cursor-pointer flex flex-col items-center justify-center gap-1"
          >
            <ImagePlus className="h-6 w-6 text-slate-500" />
            <span className="text-xs font-bold text-slate-900">
              {uploadingBannerId === 'new'
                ? 'Uploading Banner(s)...'
                : 'Upload One or Multiple Banner Images'}
            </span>
            <span className="text-[11px] text-slate-500">
              PNG, JPG or WebP • Recommended ratio: 6:1
            </span>
          </button>

          <button
            type="button"
            onClick={handleAddEmptyBanner}
            className="sm:w-44 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 p-4 text-center transition cursor-pointer flex flex-col items-center justify-center gap-1.5"
          >
            <Plus className="h-5 w-5 text-[#0a2558]" />
            <span className="text-xs font-bold text-[#0a2558]">Add Blank Slot</span>
          </button>
        </div>

        {/* Custom Banners List */}
        {config.customBanners.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-600">
                Uploaded Banners ({config.customBanners.length})
              </h3>
            </div>

            {config.customBanners.map((banner, index) => {
              const scheduleInfo = isWithinSchedule(banner.startDate, banner.expiryDate);
              const validUrl = isValidHttpUrl(banner.destinationUrl);
              const statusBadge = !banner.enabled
                ? { label: 'Paused', cls: 'bg-slate-100 text-slate-600' }
                : !banner.imageUrl || !validUrl
                ? { label: 'Incomplete', cls: 'bg-amber-100 text-amber-800' }
                : scheduleInfo.status === 'scheduled'
                ? { label: 'Scheduled', cls: 'bg-blue-100 text-blue-800' }
                : scheduleInfo.status === 'expired'
                ? { label: 'Expired', cls: 'bg-rose-100 text-rose-700' }
                : { label: 'Active', cls: 'bg-emerald-100 text-emerald-700' };

              const bannerCtr =
                banner.impressions > 0
                  ? ((banner.clicks / banner.impressions) * 100).toFixed(1)
                  : '0.0';

              return (
                <div
                  key={banner.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                >
                  {/* Card Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#0a2558] text-[10px] font-black text-[#fde047]">
                        #{index + 1}
                      </span>
                      <input
                        type="text"
                        value={banner.title || ''}
                        onChange={(e) =>
                          updateBannerField(banner.id, 'title', e.target.value)
                        }
                        placeholder={`Sponsor / Banner #${index + 1}`}
                        className="w-full max-w-[220px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 focus:border-[#0a2558] focus:outline-hidden"
                      />
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold shrink-0 ${statusBadge.cls}`}>
                        {statusBadge.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={banner.enabled}
                        onClick={() =>
                          updateBannerField(banner.id, 'enabled', !banner.enabled)
                        }
                        title={banner.enabled ? 'Pause this banner' : 'Enable this banner'}
                        className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                          banner.enabled ? 'bg-emerald-600' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                            banner.enabled ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteBanner(banner.id)}
                        className="rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 p-1.5 text-rose-700 transition cursor-pointer"
                        title="Delete Banner"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Image Preview / Upload */}
                  {!banner.imageUrl ? (
                    <button
                      type="button"
                      onClick={() => triggerUploadForBanner(banner.id)}
                      disabled={uploadingBannerId === banner.id}
                      className="w-full rounded-xl border-2 border-dashed border-slate-300 bg-white hover:border-[#0a2558] p-4 text-center text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      {uploadingBannerId === banner.id
                        ? 'Uploading...'
                        : 'Click to Upload Image (PNG, JPG, WebP)'}
                    </button>
                  ) : (
                    <div className="space-y-2">
                      {previewErrors[banner.id] ? (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-center text-xs text-rose-700">
                          Unable to load preview. Please replace image.
                        </div>
                      ) : (
                        <div className="mx-auto max-w-[468px] rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs relative group">
                          <img
                            src={banner.imageUrl}
                            alt={banner.title || `Banner ${index + 1}`}
                            onError={() =>
                              setPreviewErrors((prev) => ({ ...prev, [banner.id]: true }))
                            }
                            className="w-full h-auto max-h-[76px] object-contain rounded-lg mx-auto"
                          />
                        </div>
                      )}
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>
                          👁 {banner.impressions.toLocaleString()} • 🖱 {banner.clicks.toLocaleString()} • CTR {bannerCtr}%
                        </span>
                        <button
                          type="button"
                          onClick={() => triggerUploadForBanner(banner.id)}
                          disabled={uploadingBannerId === banner.id}
                          className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 px-2.5 py-1 font-bold text-slate-700 cursor-pointer"
                        >
                          <Upload className="h-3 w-3" />
                          <span>{uploadingBannerId === banner.id ? 'Uploading...' : 'Replace'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Destination URL */}
                  <div className="space-y-1">
                    <div className="relative">
                      <input
                        type="url"
                        value={banner.destinationUrl}
                        onChange={(e) => {
                          setUrlErrors((prev) => ({ ...prev, [banner.id]: '' }));
                          updateBannerField(banner.id, 'destinationUrl', e.target.value);
                        }}
                        placeholder="Destination URL (https://example.com)"
                        className={`w-full rounded-xl border bg-white px-3 py-2 pr-9 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-hidden ${
                          urlErrors[banner.id]
                            ? 'border-rose-400 focus:border-rose-500'
                            : 'border-slate-200 focus:border-[#0a2558]'
                        }`}
                      />
                      {validUrl && (
                        <a
                          href={banner.destinationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Test URL"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0a2558]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    {urlErrors[banner.id] && (
                      <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span>{urlErrors[banner.id]}</span>
                      </p>
                    )}
                  </div>

                  {/* Optional Dates */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="flex items-center gap-1 text-[10px] font-bold text-slate-500 mb-0.5">
                        <Calendar className="h-3 w-3" />
                        <span>Start Date (Opt)</span>
                      </label>
                      <input
                        type="date"
                        value={banner.startDate || ''}
                        onChange={(e) =>
                          updateBannerField(banner.id, 'startDate', e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-900 focus:border-[#0a2558] focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1 text-[10px] font-bold text-slate-500 mb-0.5">
                        <Calendar className="h-3 w-3" />
                        <span>Expiry Date (Opt)</span>
                      </label>
                      <input
                        type="date"
                        value={banner.expiryDate || ''}
                        onChange={(e) =>
                          updateBannerField(banner.id, 'expiryDate', e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-900 focus:border-[#0a2558] focus:outline-hidden"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Save & Publish CTA */}
        <div className="pt-2 flex justify-end border-t border-slate-100">
          <button
            type="button"
            onClick={handleSaveAndPublish}
            disabled={isSaving || Boolean(uploadingBannerId)}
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
