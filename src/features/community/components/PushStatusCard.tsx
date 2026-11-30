/**
 * Carte « Notifications de cet appareil » (réglages de la Communauté).
 * Les push ne sont pas désactivables dans l'app : cette carte ne propose AUCUN
 * interrupteur. Elle dit seulement si Android les autorise et, sinon, ouvre
 * les réglages d'Android. Lecture locale : aucune requête réseau.
 */

import React, {useCallback, useEffect, useState} from 'react';
import {AppState, View, StyleSheet} from 'react-native';
import {Button, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {pushStore} from '@shared/store';

type Permission = 'granted' | 'denied' | 'undetermined';

export function pushStatusView(permission: Permission | null): {
  textKey: string;
  showButton: boolean;
} | null {
  if (permission === null) {
    return null;
  }
  return permission === 'granted'
    ? {textKey: 'communityApp.settings.pushOn', showButton: false}
    : {textKey: 'communityApp.settings.pushOff', showButton: true};
}

export function PushStatusCard() {
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const [permission, setPermission] = useState<Permission | null>(null);

  const refresh = useCallback(() => {
    pushStore.readPermission().then(setPermission);
  }, []);

  useEffect(() => {
    refresh();
    // Retour depuis les réglages d'Android : on relit.
    const sub = AppState.addEventListener('change', next => {
      if (next === 'active') {
        refresh();
      }
    });
    return () => sub.remove();
  }, [refresh]);

  const view = pushStatusView(permission);
  if (!view) {
    return null;
  }
  return (
    <View
      style={[
        styles.view1,
        {padding: spacing.md, gap: spacing.xs, borderRadius: radii.md, borderColor: colors.borderLight, backgroundColor: colors.bgSurfaceAlt},
      ]}
      testID="community-push-status">
      <Text style={[styles.text1, {color: colors.textPrimary}]}>
        {t('communityApp.settings.pushTitle')}
      </Text>
      <Text style={[styles.text2, {color: colors.textSecondary}]}>{t(view.textKey)}</Text>
      {view.showButton ? (
        <Button
          label={t('communityApp.settings.pushOpen')}
          onPress={() => { pushStore.openSystemSettings(); }}
          testID="community-push-open-settings"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {borderWidth: 1},
  text1: {fontSize: 16, fontWeight: '700'},
  text2: {fontSize: 14},
});
