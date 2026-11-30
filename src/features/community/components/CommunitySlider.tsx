/** Curseur (sans dépendance) : piste dorée, poussoir, valeur à droite. Glisser ou utiliser les actions d'accessibilité. */

import React, {useRef, useState} from 'react';
import {PanResponder, View, StyleSheet} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';

type Props = {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  accessibilityLabel: string;
  testID?: string;
};

const THUMB = 24;

export function CommunitySlider({value, min, max, onChange, accessibilityLabel, testID}: Props) {
  const {colors, spacing} = useTheme();
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const live = useRef({min, max, onChange});
  live.current = {min, max, onChange};
  const start = useRef(0);

  const valueAt = (x: number): number => {
    const usable = Math.max(1, widthRef.current - THUMB);
    const ratio = Math.min(1, Math.max(0, (x - THUMB / 2) / usable));
    const {min: lo, max: hi} = live.current;
    return Math.round(lo + ratio * (hi - lo));
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: e => {
        start.current = e.nativeEvent.locationX;
        live.current.onChange(valueAt(e.nativeEvent.locationX));
      },
      onPanResponderMove: (_e, g) => {
        live.current.onChange(valueAt(start.current + g.dx));
      },
    }),
  ).current;

  const ratio = (value - min) / Math.max(1, max - min);
  const left = ratio * Math.max(0, width - THUMB);
  return (
    <View style={[styles.view1, {gap: spacing.lg}]}>
      <View
        {...pan.panHandlers}
        onLayout={e => {
          widthRef.current = e.nativeEvent.layout.width;
          setWidth(e.nativeEvent.layout.width);
        }}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{min, max, now: value}}
        accessibilityActions={[{name: 'increment'}, {name: 'decrement'}]}
        onAccessibilityAction={e => {
          const step = e.nativeEvent.actionName === 'increment' ? 1 : -1;
          onChange(Math.min(max, Math.max(min, value + step)));
        }}
        testID={testID}
        style={styles.view2}>
        <View style={[styles.view3, {backgroundColor: colors.borderLight}]} pointerEvents="none" />
        <View
          pointerEvents="none"
          style={[styles.view4, {left: THUMB / 2, width: left, backgroundColor: colors.goldPrestige}]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.view5,
            {left, width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: colors.goldPrestige, borderColor: colors.bgSurface},
          ]}
        />
      </View>
      <Text variant="bodyStrong" color="gold" style={styles.text1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {flexDirection: 'row', alignItems: 'center'},
  view2: {flex: 1, height: 44, justifyContent: 'center'},
  view3: {height: 4, borderRadius: 2},
  view4: {position: 'absolute', height: 4, borderRadius: 2},
  view5: {position: 'absolute', borderWidth: 2},
  text1: {minWidth: 28, textAlign: 'right'},
});
