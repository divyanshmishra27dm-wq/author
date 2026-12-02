const CACHE_NAME = 'course-editor-original-images-v1';
const MAP_STORAGE_KEY = 'course_editor_original_image_map';
const MAX_MAP_ENTRIES = 200;

function readMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(MAP_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMap(map: Record<string, string>): void {
  try {
    const keys = Object.keys(map);
    if (keys.length > MAX_MAP_ENTRIES) {
      const trimmed: Record<string, string> = {};
      for (const k of keys.slice(keys.length - MAX_MAP_ENTRIES)) {
        trimmed[k] = map[k];
      }
      localStorage.setItem(MAP_STORAGE_KEY, JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(MAP_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function getCacheKeyUrl(originalSrc: string): string {
  return `https://original-cache.local/${encodeURIComponent(originalSrc)}`;
}

/**
 * Resolves the root original image src for a given current src.
 */
export function getOriginalImageSrc(
  currentSrc?: string,
  blockOriginalSrc?: string
): string | null {
  if (blockOriginalSrc && blockOriginalSrc !== currentSrc) {
    return blockOriginalSrc;
  }
  if (!currentSrc) return null;
  const map = readMap();
  const mapped = map[currentSrc];
  if (mapped && mapped !== currentSrc) {
    return mapped;
  }
  return null;
}

/**
 * Saves the original image blob into the browser Cache API so it can be
 * restored even after page reloads or if a blob/data URL is replaced.
 */
export async function cacheOriginalImageBlob(
  originalSrc: string,
  displayUrl: string
): Promise<void> {
  if (!originalSrc || !displayUrl) return;
  try {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    const cache = await window.caches.open(CACHE_NAME);
    const cacheKey = getCacheKeyUrl(originalSrc);
    const existing = await cache.match(cacheKey);
    if (existing) return;

    const res = await fetch(displayUrl);
    if (!res.ok) return;
    const blob = await res.blob();
    await cache.put(
      cacheKey,
      new Response(blob, {
        headers: { 'Content-Type': blob.type || 'image/png' },
      })
    );
  } catch {
    // Cache API may be unavailable in insecure contexts; localStorage URL mapping still works
  }
}

/**
 * Links a newly saved edited image src back to its root original image src.
 */
export function registerEditedImage(
  previousSrc: string,
  newEditedSrc: string,
  blockOriginalSrc?: string
): string {
  const map = readMap();
  const rootOriginal =
    (blockOriginalSrc && blockOriginalSrc.trim()) ||
    map[previousSrc] ||
    previousSrc;

  if (newEditedSrc && rootOriginal && newEditedSrc !== rootOriginal) {
    map[newEditedSrc] = rootOriginal;
    writeMap(map);
  }
  return rootOriginal;
}

/**
 * Retrieves a cached File for the original image if stored in Cache API.
 */
export async function getCachedOriginalFile(
  originalSrc: string
): Promise<File | null> {
  try {
    if (typeof window === 'undefined' || !('caches' in window)) return null;
    const cache = await window.caches.open(CACHE_NAME);
    const match = await cache.match(getCacheKeyUrl(originalSrc));
    if (!match) return null;
    const blob = await match.blob();
    const rawName = originalSrc.split('/').pop() || 'original.png';
    const cleanName = rawName.startsWith('data:') ? 'original.png' : rawName;
    return new File([blob], cleanName, { type: blob.type || 'image/png' });
  } catch {
    return null;
  }
}
