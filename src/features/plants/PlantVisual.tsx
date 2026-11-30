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

export function PlantVisual({ plant, style, reveal = false }: {
  plant: { species: string; photo?: string; photoMode?: PhotoMode; photoFit?: PhotoFit; botanicalImage?: BotanicalImage };
  style?: StyleProp<ViewStyle>;
  reveal?: boolean;
}) {
  const styles = useReadableStyles(baseStyles);
  const { settings } = useAccessibility();
  const animate = reveal && !settings.reduceMotion;
  const progress = useRef(new Animated.Value(0)).current;
  const [frameWidth, setFrameWidth] = useState(0);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!animate) { if (loaded) progress.setValue(1); return; }
    if (!frameWidth || !loaded) return;
    const wipe = Animated.timing(progress, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== 'web' });
    wipe.start();
    return () => wipe.stop();
  }, [animate, frameWidth, loaded, progress]);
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
      onLoadEnd={reveal ? () => setLoaded(true) : undefined}
      onError={() => { if (remote) setFailedUrl(reference.url); }}
      style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }, animate && { transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1.035, 1] }) }] }]}
    />
    {animate && <Animated.View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, styles.revealMask, {
      transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, frameWidth] }) }],
    }]} />}
    </View>
    {remote && <Text style={styles.credit}>Photo : {reference.author || 'source plant.id'} · {reference.license}
      {reference.licenseUrl && <Text accessibilityRole="link" style={styles.link} onPress={() => void Linking.openURL(reference.licenseUrl!)}> · Licence ↗</Text>}
    </Text>}
    {!!reference && !remote && <Text style={styles.credit}>Image de référence indisponible. {plant.photo ? 'Votre photo est affichée.' : 'Composition décorative affichée.'}</Text>}
  </View>;
}

const baseStyles = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 4 / 3, backgroundColor: palette.paper, overflow: 'hidden' },
  revealMask: { backgroundColor: palette.paper },
  credit: { padding: 8, fontSize: 10, lineHeight: 16, color: palette.muted }, link: { textDecorationLine: 'underline' },
});
