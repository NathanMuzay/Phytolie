// Would this plant be happy here? Compares a species' broad needs (light, temperature,
// humidity) with each room of the user's home plan. Needs come from plant groups, not a
// species database, so every result is a guide to check against a botanical sheet.
import { botanicalSearchText } from '../plants/botanicalNames.ts';
import { careDefaults } from '../plants/care.ts';
import { estimatePlacement, homeLevels, levelLabel, speciesLight, type Exposure, type HomeArea, type HomePlan } from '../home/home.ts';

export type Humidity = 'low' | 'medium' | 'high';
export type PlantNeeds = {
  group: string; preferred: Exposure; tolerated: Exposure[];
  minTemp: number; maxTemp: number; humidity: Humidity; interval: number;
  /** True when no group matched: the needs are a generic houseplant profile. */
  generic: boolean;
};
export const exposureWords: Record<Exposure, string> = { shade: 'Faible lumière', indirect: 'Lumière indirecte', sun: 'Soleil direct' };
export const humidityWords: Record<Humidity, string> = { low: 'Air sec toléré', medium: 'Humidité moyenne', high: 'Air humide' };

const groups: { test: RegExp; needs: Omit<PlantNeeds, 'interval' | 'generic'> }[] = [
  { test: /dracaena trifasciata|sansevieria|zamioculcas|plante zz/, needs: { group: 'Plante très tolérante', preferred: 'indirect', tolerated: ['shade', 'sun'], minTemp: 12, maxTemp: 30, humidity: 'low' } },
  { test: /cactus|succulent|aloe|agave|crassula|echeveria|haworthia|sedum|opuntia/, needs: { group: 'Cactus et succulentes', preferred: 'sun', tolerated: ['indirect'], minTemp: 10, maxTemp: 32, humidity: 'low' } },
  { test: /foug[eè]re|fern|nephrolepis|calathea|goeppertia|maranta|fittonia|asplenium|adiantum/, needs: { group: 'Plantes de sous-bois', preferred: 'indirect', tolerated: ['shade'], minTemp: 16, maxTemp: 26, humidity: 'high' } },
  { test: /orchid|phalaenopsis|dendrobium|cattleya|oncidium/, needs: { group: 'Orchidées', preferred: 'indirect', tolerated: [], minTemp: 18, maxTemp: 28, humidity: 'high' } },
  { test: /pothos|epipremnum|spathiphyllum|chlorophytum|aglaonema|philodendron hederaceum/, needs: { group: 'Feuillage tolérant l’ombre', preferred: 'indirect', tolerated: ['shade'], minTemp: 15, maxTemp: 28, humidity: 'medium' } },
  { test: /monstera|philodendron|ficus|anthurium|pilea|dracaena|alocasia|strelitzia|peperomia|begonia|schefflera/, needs: { group: 'Plantes vertes tropicales', preferred: 'indirect', tolerated: [], minTemp: 16, maxTemp: 28, humidity: 'medium' } },
  { test: /basilic|basil|thym|romarin|lavande|olivier|olea|citrus|citronnier|laurier|geranium|pelargonium|bougainvill/, needs: { group: 'Plantes de plein soleil', preferred: 'sun', tolerated: [], minTemp: 5, maxTemp: 35, humidity: 'low' } },
];

export function plantNeeds(species: string): PlantNeeds {
  const text = botanicalSearchText(species);
  const match = groups.find(group => group.test.test(text));
  const base = match?.needs ?? { group: 'Plante d’intérieur (profil générique)', preferred: 'indirect' as Exposure, tolerated: [] as Exposure[], minTemp: 15, maxTemp: 26, humidity: 'medium' as Humidity };
  const light = speciesLight(species);
  return { ...base, preferred: light?.preference ?? base.preferred, interval: careDefaults(species).interval, generic: !match && !light };
}

export type RoomFit = {
  areaId: string; name: string; level: string; garden: boolean;
  exposure: Exposure; score: number; verdict: 'good' | 'possible' | 'poor';
  temperature: number | null; reasons: string[];
};
export const verdictWords: Record<RoomFit['verdict'], string> = { good: 'Devrait s’y plaire', possible: 'Possible, avec quelques ajustements', poor: 'Peu adaptée' };

const humidRoom = /salle de bain|salle d.eau|sdb|douche|bain|cuisine/i;
const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

/** Points where a plant could stand: the room centre and a spot near each window. */
function spots(area: HomeArea) {
  const centre = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
  const inset = Math.min(.8, area.width / 3, area.height / 3);
  return [centre, ...area.windows.map(w => ({
    x: area.x + (w.wall === 'left' ? inset : w.wall === 'right' ? area.width - inset : w.offset),
    y: area.y + (w.wall === 'top' ? inset : w.wall === 'bottom' ? area.height - inset : w.offset),
  }))];
}

export function fitInHome(species: string, home: HomePlan | undefined, plants: { room: string; temperature: number; archivedAt?: string | null }[], month = new Date().getMonth() + 1): { needs: PlantNeeds; rooms: RoomFit[] } {
  const needs = plantNeeds(species);
  if (!home) return { needs, rooms: [] };
  const rooms: RoomFit[] = [];
  for (const level of homeLevels(home)) {
    for (const area of level.areas) {
      // Best spot in the room for this plant's light needs.
      let best: { exposure: Exposure; light: number; hours: number | null } | null = null;
      for (const spot of spots(area)) {
        const estimate = estimatePlacement(home, { areaId: area.id, ...spot, height: 1, preference: needs.preferred }, species);
        if (!estimate) continue;
        const light = estimate.score ?? (estimate.exposure === needs.preferred ? 85 : needs.tolerated.includes(estimate.exposure) ? 60 : 25);
        if (!best || light > best.light) best = { exposure: estimate.exposure, light, hours: estimate.hours };
      }
      if (!best) continue;
      const reasons: string[] = [];
      let score = best.light;
      reasons.push(best.exposure === needs.preferred ? `${exposureWords[best.exposure]} à son meilleur emplacement, ce qu’elle préfère.`
        : needs.tolerated.includes(best.exposure) ? `${exposureWords[best.exposure]} au mieux : elle le tolère.`
        : `${exposureWords[best.exposure]} au mieux, alors qu’elle préfère : ${exposureWords[needs.preferred].toLowerCase()}.`);
      if (best.hours != null) reasons.push(`Environ ${best.hours.toFixed(1)} h de soleil direct possible ce mois-ci.`);
      // Temperature: what the user recorded for plants already in this room.
      const known = plants.filter(p => !p.archivedAt && p.room.trim().toLowerCase() === area.name.trim().toLowerCase() && Number.isFinite(p.temperature)).map(p => p.temperature).sort((a, b) => a - b);
      const temperature = known.length ? known[Math.floor(known.length / 2)] : null;
      if (temperature != null) {
        if (temperature < needs.minTemp) { score -= 30; reasons.push(`Environ ${temperature} °C relevés ici : trop frais (minimum ${needs.minTemp} °C).`); }
        else if (temperature > needs.maxTemp) { score -= 20; reasons.push(`Environ ${temperature} °C relevés ici : trop chaud (maximum ${needs.maxTemp} °C).`); }
        else reasons.push(`Environ ${temperature} °C relevés ici : dans sa plage (${needs.minTemp}–${needs.maxTemp} °C).`);
      }
      if (area.kind === 'garden') {
        const winter = month >= 11 || month <= 3;
        if (needs.minTemp >= 10) { score -= winter ? 35 : 10; reasons.push(`À l’extérieur : à rentrer dès que les nuits passent sous ${needs.minTemp} °C.`); }
      } else if (humidRoom.test(area.name)) {
        if (needs.humidity === 'high') { score += 10; reasons.push('Pièce humide : un atout pour elle.'); }
        if (needs.humidity === 'low') { score -= 10; reasons.push('Pièce humide : elle préfère un air plus sec.'); }
      } else if (needs.humidity === 'high') reasons.push('Air souvent sec en intérieur : regroupez-la avec d’autres plantes ou placez-la près d’une soucoupe de billes humides.');
      score = clamp(score);
      rooms.push({ areaId: area.id, name: area.name, level: levelLabel(level.floor), garden: area.kind === 'garden', exposure: best.exposure, score, temperature,
        verdict: score >= 70 ? 'good' : score >= 45 ? 'possible' : 'poor', reasons });
    }
  }
  rooms.sort((a, b) => b.score - a.score);
  return { needs, rooms };
}
