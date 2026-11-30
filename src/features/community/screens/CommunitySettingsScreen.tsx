/**
 * Réglages de la Communauté (reprend site : CommunityApp.jsx, écran Réglages).
 * Six interrupteurs, enregistrés par un bouton. Le Worker les enregistre mais
 * ne les applique pas encore : l'écran le dit, il ne promet rien (rapport §11.9).
 */

import React, {useEffect, useState, useSyncExternalStore} from 'react';
import {ActivityIndicator, ScrollView, Switch, View, StyleSheet} from 'react-native';
import {
  PREFS_KEYS,
  PRIVACY_KEYS,
  type CommunitySettings,
  type PrefsKey,
  type PrivacyKey,
} from '../store/communityTypes';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {CommunityButton} from '../components/CommunityButton';
import {CommunityGate} from '../components/CommunityGate';
import {CommunityState} from '../components/CommunityState';
import {PushStatusCard} from '../components/PushStatusCard';
import {saveSettingsAction, settingsStore} from '../store/settingsStore';

type Props = {
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

export function CommunitySettingsScreen({onOpenProfile, onOpenSubscription}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii, glass} = useTheme();
  const state = useSyncExternalStore(
    cb => settingsStore.subscribe(() => cb()),
    () => settingsStore.getState(),
  );
  const [draft, setDraft] = useState<CommunitySettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{key: string; error: boolean} | null>(null);

  useEffect(() => {
    settingsStore.load({force: true});
  }, []);
  // Le brouillon part des valeurs lues ; une relecture ne l'écrase pas une fois modifié.
  useEffect(() => {
    if (state.data && !draft) {
      setDraft(state.data);
    }
  }, [state.data, draft]);

  const setPrivacy = (key: PrivacyKey, value: boolean) => {
    setMessage(null);
    setDraft(d => (d ? {...d, privacy: {...d.privacy, [key]: value}} : d));
  };
  const setPrefs = (key: PrefsKey, value: boolean) => {
    setMessage(null);
    setDraft(d => (d ? {...d, prefs: {...d.prefs, [key]: value}} : d));
  };

  const save = async () => {
    if (!draft || saving) {
      return;
    }
    setSaving(true);
    setMessage(null);
    const res = await saveSettingsAction(draft);
    setSaving(false);
    setMessage(
      res.ok
        ? {key: 'communityApp.settings.saved', error: false}
        : {key: res.errorKey, error: true},
    );
  };

  const row = (label: string, value: boolean, onChange: (v: boolean) => void, testID: string) => (
    <View
      key={testID}
      style={[styles.view1, {gap: spacing.md, paddingVertical: spacing.xs}]}>
      <Text variant="bodyMedium" style={styles.text1}>
        {label}
      </Text>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={saving}
        accessibilityLabel={label}
        trackColor={{false: colors.borderLight, true: colors.goldPrestige}}
        testID={testID}
      />
    </View>
  );

  const card = (title: string, children: React.ReactNode) => (
    <View
      style={[
        styles.view2,
        {padding: spacing.lg, gap: spacing.xs, borderRadius: radii.lg, borderColor: glass.border, backgroundColor: glass.bg},
      ]}>
      <Text variant="cardTitle" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );

  const renderBody = () => {
    if (!draft) {
      if (state.status === 'error' && state.error) {
        return (
          <CommunityState
            alert
            title={t('communityApp.errors.title')}
            message={t(state.error)}
            actionLabel={t('common.retry')}
            onAction={() => { settingsStore.load({force: true}); }}
            testID="community-settings-error"
          />
        );
      }
      return (
        <View style={[styles.view3, {padding: spacing.xl}]} testID="community-settings-loading">
          <ActivityIndicator color={colors.bluePrimary} />
        </View>
      );
    }
    return (
      <>
        <Text variant="bodySmall" color="secondary" testID="community-settings-notice">
          {t('communityApp.settings.notice')}
        </Text>
        {card(
          t('communityApp.settings.privacy'),
          PRIVACY_KEYS.map(k =>
            row(t(`communityApp.settings.${k}`), draft.privacy[k], v => setPrivacy(k, v), `community-setting-${k}`),
          ),
        )}
        {card(
          t('communityApp.settings.prefs'),
          PREFS_KEYS.map(k =>
            row(t(`communityApp.settings.${k}`), draft.prefs[k], v => setPrefs(k, v), `community-setting-${k}`),
          ),
        )}
        <PushStatusCard />
        <View style={styles.view4}>
          <CommunityButton
            variant="primary"
            label={t('communityApp.settings.save')}
            onPress={() => { save(); }}
            disabled={saving}
            testID="community-settings-save"
          />
        </View>
        {message ? (
          <Text
            variant="bodySmallStrong"
            color={message.error ? 'error' : 'secondary'}
            accessibilityRole="alert"
            testID="community-settings-message">
            {t(message.key)}
          </Text>
        ) : null}
      </>
    );
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <ScrollView
        contentContainerStyle={{padding: spacing.lg, gap: spacing.md}}
        testID="screen-community-settings">
        {renderBody()}
      </ScrollView>
    </CommunityGate>
  );
}

const styles = StyleSheet.create({
  view1: {flexDirection: 'row', alignItems: 'center'},
  text1: {flex: 1},
  view2: {borderWidth: 1},
  view3: {alignItems: 'center'},
  view4: {flexDirection: 'row'},
});
