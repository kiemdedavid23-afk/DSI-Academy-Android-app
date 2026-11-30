/** Confirmation dans la page (site : .cmx-confirm) : texte, bouton principal Confirmer et bouton Annuler. */

import React from 'react';
import {View} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {CommunityButton} from './CommunityButton';

type Props = {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  disabled?: boolean;
  testID?: string;
};

export function CommunityConfirm({message, onConfirm, onCancel, disabled = false, testID}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  return (
    <View
      accessibilityRole="alert"
      testID={testID}
      style={{
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.md,
        borderWidth: 1,
        borderColor: colors.borderLight,
        backgroundColor: colors.bgSurfaceAlt,
      }}>
      <Text variant="bodySmall">{message}</Text>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm}}>
        <CommunityButton
          variant="primary"
          label={t('communityApp.member.confirm')}
          onPress={onConfirm}
          disabled={disabled}
          testID={testID ? `${testID}-yes` : undefined}
        />
        <CommunityButton label={t('communityApp.member.cancel')} onPress={onCancel} />
      </View>
    </View>
  );
}
