/**
 * Compress and resize an uploaded image file client-side before storing in IndexedDB.
 */
export async function compressImageFile(file: File, maxDim = 1280, quality = 0.82): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file'));
    el.src = dataUrl;
  });

  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Generate a clean, deterministic SVG data URL artwork for starter memories.
 */
export function makeEditorialArt(palette: [string, string, string], label: string): string {
  const [bg, accent, ink] = palette;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
    <rect width="800" height="500" fill="${bg}"/>
    <circle cx="620" cy="140" r="110" fill="${accent}" opacity="0.88"/>
    <path d="M0 360 Q220 260 440 340 T800 300 L800 500 L0 500 Z" fill="${ink}" opacity="0.14"/>
    <path d="M0 410 Q280 330 560 400 T800 370 L800 500 L0 500 Z" fill="${ink}" opacity="0.22"/>
    <rect x="48" y="48" width="190" height="32" fill="${ink}"/>
    <text x="64" y="69" fill="${bg}" font-family="monospace" font-size="14" font-weight="700">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
