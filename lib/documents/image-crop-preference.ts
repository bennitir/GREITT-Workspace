import type { ImageCropRect } from "./image-cleanup";

// A local display preference, never a replacement for the stored original.
// Storage object paths include the company; refreshed signed tokens are ignored.
function key(sourceUrl: string) {
  const url = new URL(sourceUrl, window.location.origin);
  return `gloggt:receipt-crop:v1:${url.origin}${url.pathname}`;
}

export function readImageCrop(sourceUrl: string, width: number, height: number): ImageCropRect | null {
  try {
    const value = JSON.parse(localStorage.getItem(key(sourceUrl)) ?? "null");
    if (!value || value.width !== width || value.height !== height) return null;
    const c = value.crop as ImageCropRect;
    if (!c || ![c.x, c.y, c.width, c.height].every(Number.isFinite) ||
      c.x < 0 || c.y < 0 || c.width < 1 || c.height < 1 ||
      c.x + c.width > width || c.y + c.height > height) return null;
    return c;
  } catch { return null; }
}

export function saveImageCrop(sourceUrl: string, width: number, height: number, crop: ImageCropRect | null) {
  if (crop) localStorage.setItem(key(sourceUrl), JSON.stringify({ width, height, crop }));
  else localStorage.removeItem(key(sourceUrl));
}
