// Barcodes the user has already matched to a species. A retail barcode names a product,
// not a plant, so the link is learnt once (from the printed label, a photo or typing) and
// reused the next time the same label is scanned. Stored on this device only.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'phytolie.labels.v1';
export type KnownLabel = { species: string; commonName?: string; savedAt: string };

async function readAll(): Promise<Record<string, KnownLabel>> {
  try {
    const value = JSON.parse((await AsyncStorage.getItem(KEY)) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
export async function knownLabel(barcode: string): Promise<KnownLabel | null> {
  const found = (await readAll())[barcode];
  return found && typeof found.species === 'string' && found.species.trim() ? found : null;
}
export async function rememberLabel(barcode: string, species: string, commonName?: string) {
  const all = await readAll();
  all[barcode] = { species: species.trim().slice(0, 120), commonName: commonName?.trim().slice(0, 120) || undefined, savedAt: new Date().toISOString() };
  // Keep the 300 most recent labels.
  const kept = Object.entries(all).sort((a, b) => b[1].savedAt.localeCompare(a[1].savedAt)).slice(0, 300);
  await AsyncStorage.setItem(KEY, JSON.stringify(Object.fromEntries(kept))).catch(() => {});
}
