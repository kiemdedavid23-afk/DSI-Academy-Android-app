/** Compte : identité (lecture seule), session et accès au profil / à l'abonnement. */

import React, {useEffect, useSyncExternalStore} from 'react';
import {useNavigation} from '@react-navigation/native';
import {useTranslation} from '@shared/i18n';
import {memberProfileStore, memberSubscriptionStore} from '@shared/store';
import {sessionStore} from '@core/session';
import {countryLabel} from '@core/data/countries';
import {formatShortDate, statusLabel} from '@core/utils/displayLabels';
import {
  Reveal,
  SettingsBadge,
  SettingsGroup,
  SettingsHero,
  SettingsInfoRow,
  SettingsLabel,
  SettingsRow,
  SettingsScaffold,
} from '../components/SettingsKit';

export function SettingsAccountView({onBack}: {onBack: () => void}) {
  const {t, i18n} = useTranslation();
  const navigation = useNavigation<any>();
  const lang = i18n.language?.startsWith('en') ? 'en' : 'fr';
  const profile = useSyncExternalStore(
    cb => memberProfileStore.subscribe(() => cb()),
    () => memberProfileStore.getState(),
  );
  const sub = useSyncExternalStore(
    cb => memberSubscriptionStore.subscribe(() => cb()),
    () => memberSubscriptionStore.getState(),
  );
  const sessionActive = useSyncExternalStore(
    sessionStore.subscribe,
    () => sessionStore.hasSession(),
    () => false,
  );

  useEffect(() => {
    memberProfileStore.load();
    memberSubscriptionStore.load();
  }, []);

  const p = profile.data;
  const np = t('profile.notProvided');
  const soon = t('common.comingSoon');
  const openMember = (screen: string) => navigation.navigate('MemberSpace', {screen});

  return (
    <SettingsScaffold
      title={t('settings.account.title')}
      onBack={onBack}
      backLabel={t('settings.back')}
      testID="screen-settings-account">
      <SettingsHero
        icon="UserIcon"
        title={t('settings.account.title')}
        text={t('settings.hub.accountHeroText', {defaultValue: 'Vos informations d’identité et l’état de votre session.'})}
      />

      <Reveal index={1}>
        <SettingsLabel>{t('common.readOnly')}</SettingsLabel>
      </Reveal>
      <Reveal index={2}>
        <SettingsGroup>
          <SettingsInfoRow label={t('profile.lastName')} value={p?.nom || np} />
          <SettingsInfoRow label={t('profile.firstName')} value={p?.prenom || np} />
          <SettingsInfoRow label={t('profile.email')} value={p?.email || np} />
          <SettingsInfoRow label={t('profile.whatsapp')} value={p?.whatsapp || np} />
          <SettingsInfoRow
            label={t('profile.country')}
            value={p?.pays ? countryLabel(p.pays, lang as 'fr' | 'en') : np}
          />
          <SettingsInfoRow label={t('profile.dsiId')} value={p?.identifiantDsi || np} />
        </SettingsGroup>
      </Reveal>

      <Reveal index={3}>
        <SettingsLabel>{t('settings.sections.security.title')}</SettingsLabel>
      </Reveal>
      <Reveal index={4}>
        <SettingsGroup>
          <SettingsRow
            icon="ShieldIcon"
            title={
              sessionActive
                ? t('settings.sessionActive', {defaultValue: 'Session active'})
                : t('settings.sessionInactive', {defaultValue: 'Session inactive'})
            }
          />
          <SettingsInfoRow label={t('profile.accountStatus')} value={statusLabel(t, p?.statut)} />
          <SettingsInfoRow
            label={t('rooms.subscription')}
            value={`${statusLabel(t, sub.data?.statut)} · ${formatShortDate(sub.data?.dateFin, lang)}`}
          />
        </SettingsGroup>
      </Reveal>

      <Reveal index={5}>
        <SettingsGroup>
          <SettingsRow
            icon="UserIcon"
            title={t('settings.viewProfile')}
            onPress={() => openMember('MemberProfile')}
            chevron
          />
          <SettingsRow
            icon="SubscriptionIcon"
            title={t('settings.manageSubscription', {defaultValue: 'Gérer mon abonnement'})}
            onPress={() => openMember('MemberSubscription')}
            chevron
          />
        </SettingsGroup>
      </Reveal>

      <Reveal index={6}>
        <SettingsGroup>
          <SettingsRow
            icon="HelpIcon"
            title={t('settings.contactSupport', {defaultValue: 'Contacter le support'})}
            disabled
            right={<SettingsBadge text={soon} />}
          />
          <SettingsRow
            icon="LogoutIcon"
            title={t('settings.deleteAccount', {defaultValue: 'Supprimer mon compte'})}
            danger
            disabled
            right={<SettingsBadge text={soon} />}
          />
        </SettingsGroup>
      </Reveal>
    </SettingsScaffold>
  );
}
