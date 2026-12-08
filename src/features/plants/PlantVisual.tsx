import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, View, Text, Linking, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { botanicalFor, botanicalLabel, validBotanicalImage, preferredPhotoMode, type BotanicalImage, type PhotoMode, type PhotoFit } from './botanical';
import { useAccessibility } from '../../shared/accessibility/AccessibilityProvider';
import { palette, useReadableStyles } from '../../shared/ui/theme';

const images = {
  monstera: require('../../../assets/botanical/monstera.jpg'),
  aloe: require('../../../assets/botanical/aloe.jpg'),
  ficus: require('../../../assets/botanical/ficus.jpg'),
  fern: require('../../../assets/botanical/fern.jpg'),
};

// `credit` shows the reference photo's author and licence: only the plant sheet asks for it.
export function PlantVisual({ plant, style, reveal = false, credit = false }: {
  plant: { species: string; photo?: string; photoMode?: PhotoMode; photoFit?: PhotoFit; botanicalImage?: BotanicalImage };
  style?: StyleProp<ViewStyle>;
  reveal?: boolean;
  credit?: boolean;
}) {
  const styles = useReadableStyles(baseStyles);
  const { settings } = useAccessibility();
  // Night theme: the bright studio photos are dimmed slightly and fade into the card.
  const toned = Platform.OS === 'web' && !settings.highContrast && settings.theme !== 'day';
  const animate = reveal && !settings.reduceMotion;
  const progress = useRef(new Animated.Value(0)).current;
  const [frameWidth, setFrameWidth] = useState(0);
  useEffect(() => {
    if (!animate) { if (reveal) progress.setValue(1); return; }
    if (!frameWidth) return;
    const wipe = Animated.timing(progress, { toValue: 1, duration: 320, useNativeDriver: Platform.OS !== 'web' });
    wipe.start();
    return () => wipe.stop();
  }, [animate, frameWidth, progress, reveal]);
  const personal = preferredPhotoMode(plant) === 'personal';
  const botanical = botanicalFor(plant.species);
  const [failedUrl, setFailedUrl] = useState('');
  const reference = !personal && botanical.decorative && validBotanicalImage(plant.botanicalImage) ? plant.botanicalImage : undefined;
  const remote = reference && reference.url !== failedUrl;
  const usePhoto = personal || (!remote && botanical.decorative && !!plant.photo);
  return <View><View style={[styles.frame, style]} onLayout={reveal ? event => setFrameWidth(event.nativeEvent.layout.width) : undefined}><Animated.Image
      source={remote ? { uri: reference.url } : usePhoto ? { uri: plant.photo } : images[botanical.key]}
      resizeMode={usePhoto ? plant.photoFit ?? 'contain' : 'contain'}
      accessibilityLabel={usePhoto ? `Photo personnelle : ${plant.species}` : botanicalLabel(plant)}
      onError={() => { if (remote) setFailedUrl(reference.url); }}
      style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }, toned && styles.toned, animate && { transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1.075, 1] }) }] }]}
    />
    {toned && <View pointerEvents="none" aria-hidden style={styles.fade} />}
    {animate && <Animated.View testID="plant-photo-reveal" pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, styles.revealMask, {
      transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, frameWidth] }) }],
    }]} />}
    </View>
    {credit && remote && <Text style={styles.credit}>Photo : {reference.author || 'source plant.id'} · {reference.license}
      {reference.licenseUrl && <Text accessibilityRole="link" style={styles.link} onPress={() => void Linking.openURL(reference.licenseUrl!)}> · Licence ↗</Text>}
    </Text>}
    {credit && !!reference && !remote && <Text style={styles.credit}>Image de référence indisponible. {plant.photo ? 'Votre photo est affichée.' : 'Composition décorative affichée.'}</Text>}
  </View>;
}

const baseStyles = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 4 / 3, backgroundColor: palette.paper, overflow: 'hidden' },
  toned: { filter: 'brightness(.84) saturate(.9) contrast(1.05)' } as object,
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%', backgroundImage: 'linear-gradient(to bottom, rgba(17, 35, 28, 0), rgba(17, 35, 28, .55))' } as object,
  revealMask: { backgroundColor: palette.paper },
  credit: { padding: 8, fontSize: 10, lineHeight: 16, color: palette.muted }, link: { textDecorationLine: 'underline' },
});
