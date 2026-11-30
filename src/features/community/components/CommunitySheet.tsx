/**
 * Feuille du bas de la Communauté (site : CommunityMenu.jsx, .cmx-sheet) :
 * titre, bouton fermer et lignes de 52 dp. Sert au menu et au bouton « Nouvelle ».
 */

import React from 'react';
import {Modal, Pressable, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Icon, Text, touch, useTheme, withAlpha, type IconName} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';

export type SheetItem = {
  id: string;
  label: string;
  icon: IconName;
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
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          backgroundColor: withAlpha(colors.bgDarkPremium, 0.55),
        }}>
        <Pressable
          accessible={false}
          onPress={() => undefined}
          style={{
            padding: spacing.lg,
            paddingBottom: spacing.lg + insets.bottom,
            backgroundColor: colors.bgSurface,
            borderWidth: 1,
            borderColor: colors.borderLight,
            borderTopLeftRadius: radii.lg,
            borderTopRightRadius: radii.lg,
          }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: spacing.sm,
            }}>
            <Text variant="subtitle" accessibilityRole="header">
              {title}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('communityApp.actions.close')}
              style={{
                width: touch.min,
                height: touch.min,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radii.round,
                borderWidth: 1,
                borderColor: glass.border,
                backgroundColor: glass.bg,
              }}>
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
              <Icon name={item.icon} size={22} color={item.danger ? colors.error : colors.textPrimary} />
              <Text variant="bodyStrong" color={item.danger ? 'error' : 'primary'}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
