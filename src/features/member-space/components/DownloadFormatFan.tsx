/**
 * Bouton « Télécharger » : au toucher, les formats sortent autour du bouton en
 * éventail (pastilles blanches avec coin plié coloré et nom du format).
 * Générique : il affiche tous les formats qu'on lui donne, sans limite de nombre.
 */

import React, {useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Animated, Pressable, StyleSheet, View} from 'react-native';
import {Text, useTheme, memberCardPalette as pal} from '@shared/designsystem';
import {DownloadGlyph} from '../rooms/profile/components/ProfileIcons';

export type FanFormat = {id: string; label: string; color: string};

type Props = {
  formats: FanFormat[];
  busyId: string | null;
  onSelect: (id: string) => void;
  label?: string;
};

const BTN = 68;
const CHIP_W = 58;
const CHIP_H = 70;
const RADIUS = 112;
const ZONE_W = 2 * (RADIUS + CHIP_W);
const ZONE_H = RADIUS + CHIP_H + BTN / 2 + 8;

export function DownloadFormatFan({formats, busyId, onSelect, label}: Props) {
  const {colors, elevation} = useTheme();
  const [open, setOpen] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(progress, {
      toValue: open ? 1 : 0,
      useNativeDriver: true,
      friction: 7,
      tension: 80,
    }).start();
  }, [open, progress]);

  const n = formats.length;
  // Arc au-dessus du bouton : de 150° à 30°. Un seul format : droit au-dessus.
  const angleOf = (i: number) => {
    const from = n === 1 ? 90 : 150;
    const to = n === 1 ? 90 : 30;
    const a = n === 1 ? from : from + ((to - from) * i) / (n - 1);
    return (a * Math.PI) / 180;
  };

  return (
    <View style={styles.zone}>
      {open ? (
        <Pressable
          style={styles.catcher}
          onPress={() => setOpen(false)}
          accessibilityLabel="Fermer"
        />
      ) : null}

      <>
        {formats.map((f, i) => {
          const a = angleOf(i);
          const dx = Math.cos(a) * RADIUS;
          const dy = -Math.sin(a) * RADIUS;
          const busy = busyId === f.id;
          return (
            <Animated.View
              key={f.id}
              pointerEvents={open ? 'auto' : 'none'}
              style={[
                styles.chipWrap,
                {
                  opacity: progress,
                  transform: [
                    {translateX: progress.interpolate({inputRange: [0, 1], outputRange: [0, dx]})},
                    {translateY: progress.interpolate({inputRange: [0, 1], outputRange: [0, dy]})},
                    {scale: progress.interpolate({inputRange: [0, 1], outputRange: [0.4, 1]})},
                  ],
                },
              ]}>
              <Pressable
                onPress={() => {
                  setOpen(false);
                  onSelect(f.id);
                }}
                disabled={busyId !== null}
                accessibilityRole="button"
                accessibilityLabel={`${label ?? 'Télécharger'} ${f.label}`}
                style={[styles.chip, {backgroundColor: pal.white, elevation: elevation.card}]}
                testID={`download-format-${f.id}`}>
                <View style={[styles.fold, {borderTopColor: f.color}]} />
                {busy ? (
                  <ActivityIndicator size="small" color={f.color} />
                ) : (
                  <Text style={styles.chipText}>{f.label}</Text>
                )}
              </Pressable>
            </Animated.View>
          );
        })}

        <Pressable
          onPress={() => setOpen(o => !o)}
          accessibilityRole="button"
          accessibilityLabel={label ?? 'Télécharger'}
          style={[styles.btn, {backgroundColor: colors.bgDarkPremium, elevation: elevation.card}]}
          testID="download-button">
          {busyId ? (
            <ActivityIndicator color={pal.white} />
          ) : (
            <DownloadGlyph size={30} color={pal.white} />
          )}
        </Pressable>
      </>
    </View>
  );
}

const styles = StyleSheet.create({
  zone: {width: ZONE_W, height: ZONE_H, alignSelf: 'center'},
  catcher: StyleSheet.absoluteFill,
  btn: {
    position: 'absolute',
    left: ZONE_W / 2 - BTN / 2,
    top: ZONE_H - BTN,
    width: BTN,
    height: BTN,
    borderRadius: BTN / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipWrap: {
    position: 'absolute',
    width: CHIP_W,
    height: CHIP_H,
    left: ZONE_W / 2 - CHIP_W / 2,
    top: ZONE_H - BTN / 2 - CHIP_H / 2,
  },
  chip: {
    flex: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fold: {
    position: 'absolute',
    top: 0,
    right: 0,
    borderTopWidth: 18,
    borderLeftWidth: 18,
    borderLeftColor: 'transparent',
  },
  chipText: {fontSize: 14, fontWeight: '700', color: pal.chipText},
});
