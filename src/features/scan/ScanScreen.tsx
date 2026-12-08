// "En magasin": identify a plant from its shop label (barcode + printed name), a photo of
// the plant or its name, then show whether it would thrive in the user's home, room by room.
import { useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { GooeySearch } from '../../shared/ui/GooeySearch';
import * as ImagePicker from 'expo-image-picker';
import type { HomePlan } from '../home/home';
import type { Plant } from '../../shared/model';
import { identifyPlant, readPlantLabel } from '../plants/plantApi';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Details, DetailText } from '../../shared/ui/Details';
import { RefineFrame } from '../../shared/ui/flourishes';
import { Reveal } from '../../shared/ui/motion';
import { fonts, palette, useReadableStyles } from '../../shared/ui/theme';
import { decodeBarcode, webJpeg } from '../../shared/images';
import { knownLabel, rememberLabel } from './labelMemory';
import { exposureWords, fitInHome, humidityWords, verdictWords, type RoomFit } from './plantFit';

type Found = { species: string; commonName?: string; barcode?: string; source: string };

export function ScanScreen({ token, home, plants, onAdd, onPlan }: {
  token: string; home?: HomePlan; plants: Plant[];
  onAdd: (species: string, room?: string) => void; onPlan: () => void;
}) {
  const styles = useReadableStyles(baseStyles);
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState('');
  const [status, setStatus] = useState('');
  const [pendingBarcode, setPendingBarcode] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [found, setFound] = useState<Found | null>(null);

  async function pick(camera: boolean) {
    if (camera && Platform.OS !== 'web' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) { setStatus('Autorisez l’appareil photo ou choisissez une image.'); return null; }
    const options = { quality: .7, base64: true as const };
    const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync({ ...options, mediaTypes: ['images'] });
    if (result.canceled) return null;
    const asset = result.assets[0];
    let image = asset.base64 ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}` : asset.uri;
    if (Platform.OS === 'web') image = await webJpeg(image);
    return image;
  }
  async function done(next: Found) {
    if (next.barcode) await rememberLabel(next.barcode, next.species, next.commonName);
    setPendingBarcode(null); setStatus(''); setFound(next);
  }
  async function scanLabel(camera: boolean) {
    setFound(null); setStatus('');
    const image = await pick(camera).catch(() => null);
    if (!image) return;
    setPhoto(image); setBusy('label');
    try {
      // Same label seen before: no need to read it again.
      const local = await decodeBarcode(image);
      const memory = local ? await knownLabel(local) : null;
      if (local && memory) { await done({ species: memory.species, commonName: memory.commonName, barcode: local, source: 'Étiquette déjà scannée sur cet appareil' }); return; }
      setStatus('Lecture de l’étiquette…');
      const label = await readPlantLabel(image, token);
      const barcode = local ?? label.barcode ?? undefined;
      const remembered = barcode && !local ? await knownLabel(barcode) : null;
      const species = label.scientificName || label.commonName || remembered?.species;
      if (species) { await done({ species, commonName: label.commonName ?? remembered?.commonName, barcode, source: label.scientificName || label.commonName ? 'Nom imprimé sur l’étiquette' : 'Étiquette déjà scannée sur cet appareil' }); return; }
      setPendingBarcode(barcode ?? null);
      setStatus(barcode ? `Code ${barcode} lu, mais aucun nom de plante sur l’étiquette. Photographiez la plante ou tapez son nom : le code sera retenu.` : 'Aucun nom lisible. Photographiez la plante ou tapez son nom.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Lecture impossible. Photographiez la plante ou tapez son nom.');
    } finally { setBusy(''); }
  }
  async function scanPlant(camera: boolean) {
    setFound(null); setStatus('');
    const image = await pick(camera).catch(() => null);
    if (!image) return;
    setPhoto(image); setBusy('plant'); setStatus('Identification de la plante…');
    try {
      const [best] = await identifyPlant(image, token);
      if (best.confidence < .4) { setStatus(`Identification incertaine (${best.commonName}, ${Math.round(best.confidence * 100)} %). Reprenez la photo ou tapez le nom.`); return; }
      await done({ species: best.scientificName, commonName: best.commonName, barcode: pendingBarcode ?? undefined, source: `Photo identifiée par plant.id · ${Math.round(best.confidence * 100)} %` });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Identification impossible. Tapez le nom de la plante.');
    } finally { setBusy(''); }
  }
  function submitTyped() {
    if (typed.trim().length < 2) { setStatus('Tapez au moins deux lettres du nom.'); return; }
    void done({ species: typed.trim(), barcode: pendingBarcode ?? undefined, source: 'Nom saisi' });
  }

  const result = found ? fitInHome(found.species, home, plants) : null;
  const best = result?.rooms[0];
  return <View style={styles.page}>
    <View style={styles.intro}>
      <Text accessibilityRole="header" style={styles.title}>Scanner en magasin</Text>
      <Text style={styles.lead}>Photographiez l’étiquette : Phytolie vous dit si la plante se plaira chez vous.</Text>
    </View>

    <View style={styles.card}>
      <Text style={styles.cardTitle}>L’étiquette</Text>
      <View style={styles.row}>
        <ActionButton title={busy === 'label' ? 'Lecture…' : 'Photographier l’étiquette'} pending={busy === 'label'} disabled={!!busy} onPress={() => void scanLabel(true)} />
        <ActionButton title="Choisir une photo" secondary disabled={!!busy} onPress={() => void scanLabel(false)} />
      </View>
      <Details label="Pourquoi l’étiquette ?" openLabel="Masquer">
        <DetailText>Un code-barres de magasin désigne un produit, pas une espèce : aucune base publique ne relie ces codes aux plantes. Phytolie lit donc le nom imprimé sur l’étiquette, et retient le code pour le reconnaître directement la prochaine fois, sur cet appareil.</DetailText>
        <DetailText>La photo est envoyée à OpenAI via le serveur pour être lue.</DetailText>
      </Details>
      <Text style={styles.or}>Pas d’étiquette ?</Text>
      <View style={styles.row}>
        <ActionButton title={busy === 'plant' ? 'Identification…' : 'Photographier la plante'} pending={busy === 'plant'} secondary disabled={!!busy} onPress={() => void scanPlant(true)} />
      </View>
      <View style={styles.typeRow}>
        <GooeySearch accessibilityLabel="Nom de la plante" placeholder="Monstera, pothos…" label="Taper son nom" value={typed} onChangeText={setTyped} onSubmit={submitTyped} disabled={!!busy} style={styles.gooey} />
        <ActionButton title="Vérifier" secondary disabled={!!busy} onPress={submitTyped} />
      </View>
      {!!photo && <RefineFrame active={!!busy} style={styles.photoFrame}><Image source={{ uri: photo }} resizeMode="contain" style={styles.photo} /></RefineFrame>}
      {!!status && <Text accessibilityLiveRegion="polite" style={styles.status}>{status}</Text>}
    </View>

    {found && result && <Reveal key={found.species}>
      <View style={styles.card}>
        <Text style={styles.small}>{found.source}{found.barcode ? ` · code ${found.barcode}` : ''}</Text>
        <Text style={styles.plantName}>{found.commonName && found.commonName !== found.species ? found.commonName : found.species}</Text>
        {!!found.commonName && found.commonName !== found.species && <Text style={styles.species}>{found.species}</Text>}
        <View style={styles.chips}>
          {[exposureWords[result.needs.preferred], `${result.needs.minTemp}–${result.needs.maxTemp} °C`, humidityWords[result.needs.humidity], `Arrosage ~ tous les ${result.needs.interval} j`].map(text => <View key={text} style={styles.chip}><Text style={styles.chipText}>{text}</Text></View>)}
        </View>
        <Details label="D’où viennent ces besoins" openLabel="Masquer">
          <DetailText>{result.needs.generic ? 'Espèce sans profil connu : besoins d’une plante d’intérieur courante. Vérifiez sur une fiche botanique.' : `Profil du groupe « ${result.needs.group} ». Repères généraux, à confirmer sur une fiche botanique.`}</DetailText>
        </Details>
      </View>

      {best ? <View style={[styles.card, styles.verdict, best.verdict === 'good' ? styles.good : best.verdict === 'possible' ? styles.possible : styles.poor]}>
        <Text style={styles.verdictLabel}>{verdictWords[best.verdict]}</Text>
        <Text style={styles.verdictTitle}>{best.verdict === 'poor' ? 'Aucune pièce ne lui convient vraiment.' : `Le meilleur endroit : ${best.name}`}</Text>
        <Text style={styles.body}>{best.reasons[0]}</Text>
        <View style={styles.row}>
          <ActionButton title={best.verdict === 'poor' ? 'L’ajouter quand même' : `L’ajouter dans ${best.name}`} secondary={best.verdict === 'poor'} onPress={() => onAdd(found.species, best.verdict === 'poor' ? undefined : best.name)} />
        </View>
      </View> : <View style={styles.card}>
        <Text style={styles.cardTitle}>Votre maison n’est pas encore décrite</Text>
        <Text style={styles.body}>Dessinez vos pièces et leurs fenêtres pour savoir où elle se plairait.</Text>
        <View style={styles.row}><ActionButton title="Dessiner ma maison" onPress={onPlan} /><ActionButton title="L’ajouter quand même" secondary onPress={() => onAdd(found.species)} /></View>
      </View>}

      {result.rooms.length > 1 && <View style={styles.card}>
        <Text style={styles.cardTitle}>Pièce par pièce</Text>
        {result.rooms.slice(0, 8).map(room => <RoomRow key={room.areaId} room={room} />)}
      </View>}
    </Reveal>}
  </View>;
}

function RoomRow({ room }: { room: RoomFit }) {
  const styles = useReadableStyles(baseStyles);
  const color = room.verdict === 'good' ? palette.olive : room.verdict === 'possible' ? palette.terracotta : palette.danger;
  return <View style={styles.room}>
    <View style={styles.roomHead}>
      <View style={styles.roomCopy}><Text style={styles.roomName}>{room.name}</Text><Text style={styles.small}>{room.level} · {exposureWords[room.exposure]}</Text></View>
      <View style={styles.meter} accessible accessibilityLabel={`${verdictWords[room.verdict]}, ${room.score} sur 100`}>
        <View style={[styles.meterFill, { width: `${room.score}%`, backgroundColor: color }]} />
      </View>
    </View>
    <Details label={verdictWords[room.verdict]} openLabel="Masquer">{room.reasons.map(reason => <DetailText key={reason}>{reason}</DetailText>)}</Details>
  </View>;
}

const baseStyles = StyleSheet.create({
  page: { gap: 20, maxWidth: 760, width: '100%', alignSelf: 'center' },
  intro: { gap: 8 },
  title: { fontFamily: fonts.editorial, fontSize: 40, fontWeight: '500', letterSpacing: -1.2, color: palette.ink },
  lead: { fontSize: 16, lineHeight: 24, color: palette.muted },
  card: { gap: 14, padding: 22, borderRadius: 16, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface },
  cardTitle: { fontSize: 18, fontWeight: '600', color: palette.ink },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  or: { fontSize: 13, color: palette.muted, marginTop: 4 },
  gooey: { flexGrow: 1, flexBasis: 220, width: 'auto' },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' },
  input: { flexGrow: 1, flexBasis: 220, minHeight: 48, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.paper, color: palette.ink, fontSize: 15 },
  photoFrame: { borderRadius: 12, overflow: 'hidden', backgroundColor: palette.paper },
  photo: { width: '100%', height: 220 },
  status: { fontSize: 14, lineHeight: 21, color: palette.ink },
  small: { fontSize: 12, color: palette.muted },
  plantName: { fontFamily: fonts.editorial, fontSize: 30, fontWeight: '500', letterSpacing: -.8, color: palette.ink },
  species: { fontSize: 14, fontStyle: 'italic', color: palette.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: palette.sage },
  chipText: { fontSize: 12, color: palette.forest },
  verdict: { borderWidth: 1 },
  good: { borderColor: palette.olive },
  possible: { borderColor: palette.terracotta },
  poor: { borderColor: palette.danger },
  verdictLabel: { fontSize: 13, fontWeight: '600', color: palette.olive },
  verdictTitle: { fontFamily: fonts.editorial, fontSize: 24, fontWeight: '500', color: palette.ink },
  body: { fontSize: 15, lineHeight: 23, color: palette.muted },
  room: { gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: palette.sage },
  roomHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  roomCopy: { flex: 1, gap: 2 },
  roomName: { fontSize: 15, fontWeight: '600', color: palette.ink },
  meter: { width: 120, height: 6, borderRadius: 3, backgroundColor: palette.sage, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: 3 },
});
