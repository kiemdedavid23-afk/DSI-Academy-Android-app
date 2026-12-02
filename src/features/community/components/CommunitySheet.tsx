/**
 * Feuille du bas de la Communauté (site : CommunityMenu.jsx, .cmx-sheet) :
 * titre, bouton fermer et lignes de 52 dp. Sert au menu et au bouton « Nouvelle ».
 */

import React from 'react';
import {Modal, Pressable, View, StyleSheet} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Icon, Text, touch, useTheme, withAlpha, type IconName} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';

export type SheetItem = {
  id: string;
  label: string;
  icon: IconName;
  /** Entrée correspondant à l'écran affiché (tuile dorée + coche). */
  active?: boolean;
  /** Action destructive (site : .is-danger). */
  danger?: boolean;
  onPress: () => void;
};

type Props = {
  visible: boolean;
  title: string;
  items: SheetItem[];
  onClose: () => void;
  testID?: string;
};

export function CommunitySheet({visible, title, items, onClose, testID}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii, glass} = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <Pressable
        accessibilityLabel={t('communityApp.actions.close')}
        onPress={onClose}
        testID={testID}
        style={[styles.pressable1, {backgroundColor: withAlpha(colors.bgDarkPremium, 0.55)}]}>
        <Pressable
          accessible={false}
          onPress={() => undefined}
          style={[
            styles.pressable2,
            {padding: spacing.lg, paddingBottom: spacing.lg + insets.bottom, backgroundColor: colors.bgSurface, borderColor: colors.borderLight, borderTopLeftRadius: radii.lg, borderTopRightRadius: radii.lg},
          ]}>
          <View
            style={[styles.view1, {marginBottom: spacing.sm}]}>
            <Text variant="subtitle" accessibilityRole="header">
              {title}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('communityApp.actions.close')}
              style={[
                styles.pressable3,
                {width: touch.min, height: touch.min, borderRadius: radii.round, borderColor: glass.border, backgroundColor: glass.bg},
              ]}>
              <Icon name="XIcon" size={20} color={colors.textPrimary} />
            </Pressable>
          </View>
          {items.map(item => (
            <Pressable
              key={item.id}
              onPress={item.onPress}
              accessibilityRole="button"
              testID={`community-sheet-${item.id}`}
              style={({pressed}) => ({
                minHeight: touch.min + spacing.xs,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                paddingHorizontal: spacing.sm,
                borderRadius: radii.md,
                backgroundColor: pressed ? colors.bgSurfaceAlt : 'transparent',
              })}>
              <View
                style={[
                  styles.tile,
                  {
                    borderRadius: radii.md,
                    backgroundColor: item.active ? colors.goldLight : colors.blueLight,
                    borderColor: item.active ? colors.goldBorder : 'transparent',
                  },
                ]}>
                <Icon
                  name={item.icon}
                  size={22}
                  color={item.danger ? colors.error : item.active ? colors.goldPrestige : colors.blueActive}
                />
              </View>
              <Text variant="bodyStrong" color={item.danger ? 'error' : 'primary'} style={styles.label}>
                {item.label}
              </Text>
              {item.active ? <Icon name="CheckIcon" size={20} color={colors.goldPrestige} /> : null}
            </Pressable>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  pressable1: {flex: 1, justifyContent: 'flex-end'},
  pressable2: {borderWidth: 1},
  view1: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  pressable3: {alignItems: 'center', justifyContent: 'center', borderWidth: 1},
  tile: {width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1},
  label: {flex: 1},
});
