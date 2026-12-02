/** Confidentialité : visibilité et contacts dans la Communauté (interrupteurs enregistrés aussitôt). */

import React from 'react';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {useCommunitySettings} from '../hooks/useCommunitySettings';
import {SettingsLoadState} from '../components/SettingsLoadState';
import {
  Reveal,
  SettingsGroup,
  SettingsHero,
  SettingsNote,
  SettingsScaffold,
  SettingsSwitchRow,
} from '../components/SettingsKit';

export function SettingsPrivacyView({onBack}: {onBack: () => void}) {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const s = useCommunitySettings();

  return (
    <SettingsScaffold
      title={t('settings.hub.privacy', {defaultValue: 'Confidentialité'})}
      onBack={onBack}
      backLabel={t('settings.back')}
      testID="screen-settings-privacy">
      <SettingsHero
        icon="ShieldIcon"
        title={t('settings.hub.privacyHeroTitle', {defaultValue: 'Qui peut vous voir et vous joindre'})}
        text={t('settings.hub.privacyHeroText', {defaultValue: 'Choisissez ce que les autres membres voient de vous dans la Communauté.'})}
      />
      <SettingsLoadState loading={s.loading} errorKey={s.errorKey} onRetry={s.reload} />
      {s.draft ? (
        <>
          <Reveal index={1}>
            <SettingsGroup>
              <SettingsSwitchRow
                icon="EyeIcon"
                title={t('communityApp.settings.showLastSeen')}
                value={s.draft.privacy.showLastSeen}
                onValueChange={v => s.setPrivacy('showLastSeen', v)}
                disabled={s.busy}
                testID="settings-privacy-showLastSeen"
              />
              <SettingsSwitchRow
                icon="ChatIcon"
                title={t('communityApp.settings.allowDirectMessages')}
                value={s.draft.privacy.allowDirectMessages}
                onValueChange={v => s.setPrivacy('allowDirectMessages', v)}
                disabled={s.busy}
                testID="settings-privacy-allowDirectMessages"
              />
              <SettingsSwitchRow
                icon="PhoneIcon"
                title={t('communityApp.settings.allowCalls')}
                value={s.draft.privacy.allowCalls}
                onValueChange={v => s.setPrivacy('allowCalls', v)}
                disabled={s.busy}
                testID="settings-privacy-allowCalls"
              />
            </SettingsGroup>
          </Reveal>
          <Reveal index={2}>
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
