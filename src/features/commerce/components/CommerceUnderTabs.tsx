/** Sous-onglets soulignés (Accueil, Mes achats / Favoris, …). */

import React from 'react';
import {Pressable, ScrollView, View, StyleSheet} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';

export type UnderTab<T extends string> = {id: T; label: string};

export type CommerceUnderTabsProps<T extends string> = {
  tabs: readonly UnderTab<T>[];
  active: T;
  onChange: (id: T) => void;
  accessibilityLabel?: string;
};

export function CommerceUnderTabs<T extends string>({
  tabs,
  active,
  onChange,
  accessibilityLabel,
}: CommerceUnderTabsProps<T>) {
  const {colors, spacing} = useTheme();
  return (
    <View
      style={[styles.view1, {borderBottomColor: colors.borderLight, marginHorizontal: spacing.xl}]}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={accessibilityLabel}
      contentContainerStyle={{gap: spacing.xl}}
      style={styles.scrollView1}>
      {tabs.map(tab => {
        const on = tab.id === active;
        return (
          <Pressable
            key={tab.id}
            onPress={() => onChange(tab.id)}
            accessibilityRole="tab"
            accessibilityState={{selected: on}}
            testID={`commerce-tab-${tab.id}`}
            style={styles.pressable1}>
            <Text variant={on ? 'bodyStrong' : 'bodyMedium'} color={on ? 'primary' : 'secondary'}>
              {tab.label}
            </Text>
            <View
              style={[
                styles.view3,
                on ? {backgroundColor: colors.goldPrestige} : styles.view2,
                styles.underlineOverlap,
              ]}
            />
          </Pressable>
        );
      })}
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  underlineOverlap: {marginBottom: -1},
  view1: {borderBottomWidth: 1},
  scrollView1: {flexGrow: 0},
  pressable1: {minHeight: 44, justifyContent: 'center'},
  view2: {backgroundColor: 'transparent'},
  view3: {height: 2, marginTop: 4},
});
