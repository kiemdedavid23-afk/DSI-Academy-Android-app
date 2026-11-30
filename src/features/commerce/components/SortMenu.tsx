/**
 * Tri : « Trier par [critère ▾] » comme le site (champ à fond blanc), puis une liste
 * centrée avec un bouton radio à droite de chaque choix.
 */

import React, {useState} from 'react';
import {Modal, Pressable, View, StyleSheet} from 'react-native';
import {Icon, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {SORT_KEYS, type SortKey} from '../logic/explore';

export type SortMenuProps = {
  value: SortKey;
  onChange: (key: SortKey) => void;
};

export function SortMenu({value, onChange}: SortMenuProps) {
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const [open, setOpen] = useState(false);
  const label = (key: SortKey) => t(`commerce.shell.sort.${key}`);

  return (
    <>
      <View style={[styles.view1, {gap: spacing.sm}]}>
        <Text variant="bodySmall" color="secondary">
          {t('mp.explore.sortLabel')}
        </Text>
        <Pressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`${t('mp.explore.sortLabel')} ${label(value)}`}
          testID="commerce-sort"
          style={[
            styles.pressable1,
            {backgroundColor: colors.bgSurface, borderRadius: radii.md, gap: spacing.md, paddingHorizontal: spacing.md},
          ]}>
          <Text variant="bodySmall">{label(value)}</Text>
          <Icon name="ChevronDownIcon" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>
      <Modal transparent animationType="fade" visible={open} onRequestClose={() => setOpen(false)}>
        <Pressable
          onPress={() => setOpen(false)}
          accessibilityLabel={t('common.close')}
          style={[styles.pressable2, {backgroundColor: colors.overlay, paddingHorizontal: spacing.xl}]}>
          <View
            style={[styles.view2, {backgroundColor: colors.bgSurface, borderRadius: radii.lg}]}>
            {SORT_KEYS.map((key, i) => {
              const on = key === value;
              return (
                <Pressable
                  key={key}
                  onPress={() => {
                    onChange(key);
                    setOpen(false);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{checked: on}}
                  testID={`commerce-sort-${key}`}
                  style={[
                    styles.pressable5,
                    i === 0 ? styles.pressable3 : styles.pressable4,
                    {borderTopColor: colors.borderLight, paddingHorizontal: spacing.lg},
                  ]}>
                  <Text variant="bodyStrong" color="primary">
                    {label(key)}
                  </Text>
                  <View
                    style={[styles.view3, {borderColor: on ? colors.blueActive : colors.textSecondary}]}>
                    {on ? (
                      <View
                        style={[styles.view4, {backgroundColor: colors.blueActive}]}
                      />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  view1: {alignItems: 'center', flexDirection: 'row'},
  pressable1: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  pressable2: {flex: 1, justifyContent: 'center'},
  view2: {overflow: 'hidden'},
  pressable3: {borderTopWidth: 0},
  pressable4: {borderTopWidth: 1},
  pressable5: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  view3: {
    alignItems: 'center',
    borderRadius: 11,
    borderWidth: 2,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  view4: {borderRadius: 5, height: 10, width: 10},
});
