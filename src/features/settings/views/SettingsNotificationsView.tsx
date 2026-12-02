/** Notifications : état sur l'appareil + alertes de la Communauté (messages, appels, espaces). */

import React from 'react';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {PushStatusCard} from '@features/community/components/PushStatusCard';
import {useCommunitySettings} from '../hooks/useCommunitySettings';
import {SettingsLoadState} from '../components/SettingsLoadState';
import {
  Reveal,
  SettingsGroup,
  SettingsHero,
  SettingsLabel,
  SettingsNote,
  SettingsScaffold,
  SettingsSwitchRow,
} from '../components/SettingsKit';

export function SettingsNotificationsView({onBack}: {onBack: () => void}) {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const s = useCommunitySettings();

  return (
    <SettingsScaffold
      title={t('settings.hub.notifications', {defaultValue: 'Notifications'})}
      onBack={onBack}
      backLabel={t('settings.back')}
      testID="screen-settings-notifications">
      <SettingsHero
        icon="BellIcon"
        title={t('settings.hub.notificationsHeroTitle', {defaultValue: 'Restez informé, à votre rythme'})}
        text={t('settings.hub.notificationsHeroText', {defaultValue: 'Alertes de cet appareil et de la Communauté.'})}
      />
      <Reveal index={1}>
        <PushStatusCard />
      </Reveal>
      <SettingsLoadState loading={s.loading} errorKey={s.errorKey} onRetry={s.reload} />
      {s.draft ? (
        <>
          <Reveal index={2}>
            <SettingsLabel>{t('settings.notifications.notifyTitle', {defaultValue: 'Alertes de la Communauté'})}</SettingsLabel>
          </Reveal>
          <Reveal index={3}>
            <SettingsGroup>
              <SettingsSwitchRow
                icon="ChatIcon"
                title={t('communityApp.settings.notifyMessages')}
                value={s.draft.prefs.notifyMessages}
                onValueChange={v => s.setPrefs('notifyMessages', v)}
                disabled={s.busy}
                testID="settings-notif-notifyMessages"
              />
              <SettingsSwitchRow
                icon="PhoneIcon"
                title={t('communityApp.settings.notifyCalls')}
                value={s.draft.prefs.notifyCalls}
                onValueChange={v => s.setPrefs('notifyCalls', v)}
                disabled={s.busy}
                testID="settings-notif-notifyCalls"
              />
              <SettingsSwitchRow
                icon="SpacesIcon"
                title={t('communityApp.settings.notifySpaces')}
                value={s.draft.prefs.notifySpaces}
                onValueChange={v => s.setPrefs('notifySpaces', v)}
                disabled={s.busy}
                testID="settings-notif-notifySpaces"
              />
            </SettingsGroup>
          </Reveal>
          <Reveal index={4}>
            <SettingsNote>{t('communityApp.settings.notice')}</SettingsNote>
          </Reveal>
          {s.message ? (
            <Text
              style={{color: s.message.error ? colors.dangerText : colors.textSecondary, textAlign: 'center', fontSize: 14}}
              accessibilityRole="alert">
              {t(s.message.key)}
            </Text>
          ) : null}
        </>
      ) : null}
    </SettingsScaffold>
  );
}
