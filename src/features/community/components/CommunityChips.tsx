/** Filtres en puces (site : .cmx-chip) : pilule neutre, active en or clair avec bordure or. */

import React from 'react';
import {Pressable, ScrollView, StyleSheet} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';

type Props<T extends string> = {
  options: {id: T; label: string}[];
  value: T;
  onChange: (id: T) => void;
  accessibilityLabel: string;
};

export function CommunityChips<T extends string>({options, value, onChange, accessibilityLabel}: Props<T>) {
  const {colors, spacing, radii, glass} = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={{marginHorizontal: -spacing.lg}}
      contentContainerStyle={{paddingHorizontal: spacing.lg, gap: spacing.sm}}>
      {options.map(o => {
        const active = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            accessibilityRole="radio"
            accessibilityState={{checked: active}}
            testID={`community-chip-${o.id}`}
            style={[
              styles.pressable1,
              {paddingHorizontal: spacing.lg, borderRadius: radii.pill, borderColor: active ? colors.goldPrestige : glass.border, backgroundColor: active ? colors.goldLight : glass.bg},
            ]}>
            <Text variant="bodySmallStrong" color={active ? 'primary' : 'secondary'}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pressable1: {minHeight: 40, justifyContent: 'center', borderWidth: 1},
});
