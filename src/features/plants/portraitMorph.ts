// Shared-element hand-off between the carousel and the plant sheet: the carousel records
// where the tapped portrait sat on screen; the sheet grows its photo from there; on the way
// back the carousel brings the same card to the centre and settles it into place.
export type Rect = { x: number; y: number; width: number; height: number };
let origin: { id: string; rect: Rect } | null = null;
let returning: string | null = null;

export function rememberPortrait(id: string, rect: Rect) { origin = { id, rect }; }
export function takePortrait(id: string): Rect | null {
  const found = origin?.id === id ? origin.rect : null;
  origin = null;
  if (found) returning = id;
  return found;
}
export function takeReturning(): string | null {
  const id = returning;
  returning = null;
  return id;
}
