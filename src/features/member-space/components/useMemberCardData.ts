/**
 * Données de la carte membre (profil, abonnement, niveau, photo) lues dans les
 * stores existants. Utilisé par la page Profil et par la page « Ma carte ».
 */

import {useEffect, useSyncExternalStore} from 'react';
import {useTranslation} from '@shared/i18n';
import {
  memberProfileStore,
  memberSubscriptionStore,
  referralStore,
  buildReferralInviteLink,
  useMemberAvatar,
} from '@shared/store';
import {referralLevel} from '@core/utils/referralLevel';
import {countryLabel} from '@core/data/countries';
import type {MemberCardProfile} from './MemberCard';

export function useMemberCardData(): {
  ready: boolean;
  card: MemberCardProfile | null;
  subscriptionActive: boolean;
} {
  const {t, i18n} = useTranslation();
  const lang: 'fr' | 'en' = i18n.language?.startsWith('en') ? 'en' : 'fr';

  const profile = useSyncExternalStore(
    cb => memberProfileStore.subscribe(() => cb()),
    () => memberProfileStore.getState(),
  );
  const sub = useSyncExternalStore(
    cb => memberSubscriptionStore.subscribe(() => cb()),
    () => memberSubscriptionStore.getState(),
  );
  const ref = useSyncExternalStore(referralStore.subscribe, () => referralStore.getState());
  const {avatarUrl} = useMemberAvatar();

  useEffect(() => {
    memberProfileStore.load();
    memberSubscriptionStore.load();
    referralStore.load();
  }, []);

  const p = profile.data;
  if (!p) {
    return {ready: false, card: null, subscriptionActive: false};
  }
  const actifs =
    typeof ref.data?.filleulsDirectsActifs === 'number'
      ? ref.data.filleulsDirectsActifs
      : null;
  const levelInfo = typeof actifs === 'number' ? referralLevel(actifs) : null;
  const statut = (sub.data?.statut || '').toLowerCase();
  return {
    ready: true,
    subscriptionActive: statut === 'active' || statut === 'actif',
    card: {
      identifiantDsi: p.identifiantDsi,
      nom: p.nom,
      prenom: p.prenom,
      codeParrainage: p.codeParrainagePersonnel,
      levelLabel: levelInfo
        ? t(`referral.levels.${levelInfo.level}`, {defaultValue: levelInfo.level})
        : null,
      pays:
        p.pays && p.pays.length === 2 ? countryLabel(p.pays, lang) : p.pays || null,
      email: p.email,
      whatsapp: p.whatsapp,
      inviteLink: buildReferralInviteLink(p.codeParrainagePersonnel),
      photoUrl: avatarUrl,
      language: lang,
    },
  };
}
