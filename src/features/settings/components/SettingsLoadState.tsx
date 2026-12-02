/** Chargement / erreur d'une sous-page qui lit le Worker (réglages de la Communauté). */

import React from 'react';
import {ActivityIndicator, View, StyleSheet} from 'react-native';
import {Button, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';

export function SettingsLoadState({
  loading,
  errorKey,
  onRetry,
}: {
  loading: boolean;
  errorKey: string | null;
  onRetry: () => void;
}) {
  const {t} = useTranslation();
  const {colors, radii} = useTheme();
  if (loading) {
    return (
      <View style={styles.center} testID="settings-loading">
        <ActivityIndicator color={colors.goldPrestige} />
      </View>
    );
  }
  if (errorKey) {
    return (
      <View
        style={[styles.card, {borderColor: colors.borderLight, backgroundColor: colors.bgSurface, borderRadius: radii.lg}]}
        accessibilityRole="alert"
        testID="settings-error">
        <Text style={[styles.text, {color: colors.textPrimary}]}>{t(errorKey)}</Text>
        <Button label={t('common.retry')} onPress={onRetry} variant="secondary" />
      </View>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  center: {alignItems: 'center', paddingVertical: 32},
  card: {borderWidth: 1, padding: 18, gap: 14},
  text: {fontSize: 15, lineHeight: 21},
});
