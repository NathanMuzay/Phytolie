// Web: re-encode any picked image (AVIF, BMP, large PNG…) as a JPEG of at most 1600 px,
// so the account server accepts it and the collection stays light. Falls back to the original.
export async function webJpeg(dataUrl: string): Promise<string> {
  if (typeof document === 'undefined') return dataUrl;
  try {
    const image = await loadImage(dataUrl);
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) return dataUrl;
    context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', .85);
  } catch { return dataUrl; }
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image); image.onerror = () => reject(new Error('decode')); image.src = src;
  });
}

type Detector = { detect: (source: HTMLImageElement) => Promise<{ rawValue: string }[]> };
/** Decodes a product barcode on the device when the browser offers BarcodeDetector
 * (Chrome on Android and macOS, for example). Returns null elsewhere or when unreadable. */
export async function decodeBarcode(dataUrl: string): Promise<string | null> {
  const Barcode = typeof window !== 'undefined' ? (window as unknown as { BarcodeDetector?: new (options: { formats: string[] }) => Detector }).BarcodeDetector : undefined;
  if (!Barcode) return null;
  try {
    const found = await new Barcode({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'itf'] }).detect(await loadImage(dataUrl));
    const digits = found.map(code => code.rawValue.replace(/\D/g, '')).find(code => [8, 12, 13, 14].includes(code.length));
    return digits ?? null;
  } catch { return null; }
}
