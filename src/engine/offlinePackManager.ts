// Chunked Resumable Offline Pack Downloader (Cache Storage API — iPad Safari PWA compatible)

export const AUDIO_CACHE_NAME = 'pipi-audio-packs-v1';

export interface OfflineUnitPack {
  id: string;
  title: string;
  titleZh: string;
  icon: string;
  files: string[];
  sizeMB: number;
}

export interface PackStatus {
  downloaded: number;
  total: number;
  complete: boolean;
}

function getAudioUrl(filename: string): string {
  return new URL(`./audio/${filename}`, window.location.href).href;
}

export async function loadUnitPacks(): Promise<OfflineUnitPack[]> {
  try {
    const res = await fetch('./audio/unit-packs.json');
    if (!res.ok) return [];
    return (await res.json()) as OfflineUnitPack[];
  } catch {
    return [];
  }
}

export async function inspectPackStatus(pack: OfflineUnitPack): Promise<PackStatus> {
  if (typeof caches === 'undefined') {
    return { downloaded: 0, total: pack.files.length, complete: false };
  }
  const cache = await caches.open(AUDIO_CACHE_NAME);
  let downloaded = 0;
  for (const file of pack.files) {
    const match = await cache.match(getAudioUrl(file));
    if (match) downloaded++;
  }
  return {
    downloaded,
    total: pack.files.length,
    complete: pack.files.length > 0 && downloaded >= pack.files.length,
  };
}

// Resumable download: skips any file already present in Cache Storage, writes each file immediately!
export async function downloadPackResumable(
  pack: OfflineUnitPack,
  signal: AbortSignal,
  onProgress: (status: PackStatus) => void
): Promise<PackStatus> {
  if (typeof caches === 'undefined') {
    return { downloaded: 0, total: pack.files.length, complete: false };
  }
  const cache = await caches.open(AUDIO_CACHE_NAME);
  const total = pack.files.length;
  let downloaded = 0;

  // First pass: count already-cached files (instant resume checkpoint!)
  const missing: string[] = [];
  for (const file of pack.files) {
    const hit = await cache.match(getAudioUrl(file));
    if (hit) {
      downloaded++;
    } else {
      missing.push(file);
    }
  }
  onProgress({ downloaded, total, complete: downloaded >= total });
  if (missing.length === 0) {
    return { downloaded, total, complete: true };
  }

  // Download missing files in small parallel chunks of 4 for fast & reliable iPad Wi-Fi resume
  const CONCURRENCY = 4;
  let cursor = 0;

  const worker = async () => {
    while (cursor < missing.length) {
      if (signal.aborted) return;
      const file = missing[cursor++];
      const url = getAudioUrl(file);
      try {
        const res = await fetch(url, { signal });
        if (res.ok) {
          await cache.put(url, res.clone());
          downloaded++;
          onProgress({ downloaded, total, complete: downloaded >= total });
        }
      } catch (err: unknown) {
        if (signal.aborted) return;
        // Skip single transient error so remaining files can still cache; retry on next resume
        void err;
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, missing.length) }, () => worker()));
  const finalStatus = { downloaded, total, complete: downloaded >= total };
  onProgress(finalStatus);
  return finalStatus;
}

export async function deletePackCache(pack: OfflineUnitPack): Promise<void> {
  if (typeof caches === 'undefined') return;
  const cache = await caches.open(AUDIO_CACHE_NAME);
  await Promise.all(pack.files.map((f) => cache.delete(getAudioUrl(f))));
}

export async function clearAllOfflineAudio(): Promise<void> {
  if (typeof caches === 'undefined') return;
  await caches.delete(AUDIO_CACHE_NAME);
}
