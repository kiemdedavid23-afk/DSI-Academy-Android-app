/** Curseur (sans dépendance) : piste dorée, poussoir, valeur à droite. Glisser ou utiliser les actions d'accessibilité. */

import React, {useRef, useState} from 'react';
import {PanResponder, View} from 'react-native';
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
    <View style={{flexDirection: 'row', alignItems: 'center', gap: spacing.lg}}>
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
        style={{flex: 1, height: 44, justifyContent: 'center'}}>
        <View style={{height: 4, borderRadius: 2, backgroundColor: colors.borderLight}} pointerEvents="none" />
        <View
          pointerEvents="none"
          style={{position: 'absolute', left: THUMB / 2, height: 4, borderRadius: 2, width: left, backgroundColor: colors.goldPrestige}}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left,
            width: THUMB,
            height: THUMB,
            borderRadius: THUMB / 2,
            backgroundColor: colors.goldPrestige,
            borderWidth: 2,
            borderColor: colors.bgSurface,
          }}
        />
      </View>
      <Text variant="bodyStrong" color="gold" style={{minWidth: 28, textAlign: 'right'}}>
        {value}
      </Text>
    </View>
  );
}
