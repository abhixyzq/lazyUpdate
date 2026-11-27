'use client';

export interface SaveFileOptions {
  filename: string;
  /** Data URL (e.g. data:image/png;base64,... or data:application/pdf;...) or raw text when isPlainText is true */
  data: string;
  mimeType?: string;
  isPlainText?: boolean;
  /** On native mobile, also open native Save/Share sheet so user can immediately open/save the file */
  openShareSheet?: boolean;
}

export interface SaveFileResult {
  success: boolean;
  isNative: boolean;
  locationLabel: string;
}

function extractBase64(dataUrlOrBase64: string): string {
  const commaIdx = dataUrlOrBase64.indexOf(',');
  if (dataUrlOrBase64.startsWith('data:') && commaIdx !== -1) {
    return dataUrlOrBase64.slice(commaIdx + 1);
  }
  return dataUrlOrBase64;
}

/**
 * Saves/downloads a file on both Web browsers and Capacitor Android/iOS WebViews.
 */
export async function saveFileUniversal({
  filename,
  data,
  mimeType = 'application/octet-stream',
  isPlainText = false,
  openShareSheet = true,
}: SaveFileOptions): Promise<SaveFileResult> {
  let isNative = false;
  try {
    const { Capacitor } = await import('@capacitor/core');
    isNative = Capacitor.isNativePlatform();
  } catch {
    isNative = false;
  }

  if (isNative) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const payload = isPlainText ? data : extractBase64(data);
    const relativePath = `LazyPU/${filename}`;

    let fileUri = '';
    let locationLabel = `Documents/${relativePath}`;

    try {
      const res = await Filesystem.writeFile({
        path: relativePath,
        data: payload,
        directory: Directory.Documents,
        recursive: true,
        ...(isPlainText ? { encoding: Encoding.UTF8 } : {}),
      });
      fileUri = res.uri;
    } catch {
      // Fallback to Cache directory on restricted devices so Share sheet still works
      const cacheRes = await Filesystem.writeFile({
        path: filename,
        data: payload,
        directory: Directory.Cache,
        recursive: true,
        ...(isPlainText ? { encoding: Encoding.UTF8 } : {}),
      });
      fileUri = cacheRes.uri;
      locationLabel = filename;
    }

    if (openShareSheet && fileUri) {
      try {
        const { Share } = await import('@capacitor/share');
        await Share.share({
          title: filename,
          url: fileUri,
          dialogTitle: `Save or Open ${filename}`,
        });
      } catch {
        // User dismissed share sheet; file is already saved
      }
    }

    return {
      success: true,
      isNative: true,
      locationLabel,
    };
  }

  // Standard Web Browser Download
  let downloadUrl = data;
  let objectUrlToRevoke: string | null = null;

  if (isPlainText) {
    const blob = new Blob([data], { type: mimeType });
    downloadUrl = URL.createObjectURL(blob);
    objectUrlToRevoke = downloadUrl;
  }

  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (objectUrlToRevoke) {
    setTimeout(() => URL.revokeObjectURL(objectUrlToRevoke!), 1000);
  }

  return {
    success: true,
    isNative: false,
    locationLabel: filename,
  };
}
