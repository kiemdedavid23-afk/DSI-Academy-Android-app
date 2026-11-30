/**
 * Trouver un membre (reprend site : CommunityFindMemberPage.jsx) : indication,
 * recherche en pilule + bouton, résultats en lignes de membre, carte « Mon
 * pseudonyme » avec copie. Correspondance exacte : le Worker n'est pas un annuaire.
 */

import React, {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {ActivityIndicator, ScrollView, View, StyleSheet} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {communityMeStore} from '@shared/store';
import {CommunityButton} from '../components/CommunityButton';
import {CommunityGate} from '../components/CommunityGate';
import {CommunitySearch} from '../components/CommunitySearch';
import {CommunityState} from '../components/CommunityState';
import {PersonRow} from '../components/PersonRow';
import {memberDirectory} from '../store/memberDirectoryStore';

type Props = {
  onOpenMember: (ref: string) => void;
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

export function CommunityFindMemberScreen({
  onOpenMember,
  onOpenProfile,
  onOpenSubscription,
}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii, glass} = useTheme();
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const {search} = useSyncExternalStore(
    cb => memberDirectory.subscribe(cb),
    () => memberDirectory.getState(),
  );
  const me = useSyncExternalStore(
    cb => communityMeStore.subscribe(() => cb()),
    () => communityMeStore.getState(),
  );
  const own = me.data?.profile ?? null;

  useEffect(() => {
    memberDirectory.resetSearch();
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  const submit = () => { memberDirectory.search(query); };

  const copyOwn = () => {
    const value = own?.publicPseudonym || `@${own?.pseudonym ?? ''}`;
    try {
      Clipboard.setString(value);
      setCopied(true);
      if (timer.current) {
        clearTimeout(timer.current);
      }
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{padding: spacing.lg, gap: spacing.md}}
        testID="screen-community-find">
        <Text variant="bodySmall" color="secondary">
          {t('communityApp.find.hint')}
        </Text>

        <View style={[styles.view1, {gap: spacing.sm}]}>
          <CommunitySearch
            value={query}
            onChangeText={setQuery}
            placeholder={t('communityApp.find.placeholder')}
            onSubmitEditing={submit}
            testID="community-find-input"
          />
          <CommunityButton
            variant="primary"
            label={t('communityApp.find.submit')}
            onPress={submit}
            disabled={search.status === 'loading'}
            testID="community-find-submit"
          />
        </View>

        {search.status === 'loading' ? (
          <ActivityIndicator color={colors.bluePrimary} testID="community-find-loading" />
        ) : null}
        {search.status === 'error' && search.errorKey ? (
          <CommunityState
            alert
            title={t('communityApp.errors.title')}
            message={t(search.errorKey)}
            actionLabel={t('common.retry')}
            onAction={submit}
            testID="community-find-error"
          />
        ) : null}
        {search.status === 'done' && search.items.length === 0 ? (
          <CommunityState
            title={t('communityApp.find.noResult')}
            message={t('communityApp.find.noResultHint')}
            testID="community-find-empty"
          />
        ) : null}
        {search.status === 'done'
          ? search.items.map(peer => (
              <PersonRow
                key={peer.userId}
                peer={peer}
                onPress={() => onOpenMember(peer.pseudonym || peer.userId)}
                testID={`community-find-result-${peer.userId}`}
              />
            ))
          : null}

        {own ? (
          <View
            style={[
              styles.view2,
              {gap: spacing.sm, padding: spacing.lg, borderRadius: radii.lg, borderColor: glass.border, backgroundColor: glass.bg},
            ]}>
            <Text variant="bodySmallStrong" accessibilityRole="header">
              {t('communityApp.find.ownTitle')}
            </Text>
            <Text variant="bodyStrong" color="gold">
              {own.publicPseudonym || `@${own.pseudonym}`}
            </Text>
            <Text variant="bodySmall" color="secondary">
              {t('communityApp.find.ownText')}
            </Text>
            <View style={styles.view3}>
              <CommunityButton
                icon={copied ? 'CheckIcon' : 'CopyIcon'}
                label={copied ? t('communityApp.find.copied') : t('communityApp.find.copy')}
                onPress={copyOwn}
                testID="community-find-copy"
              />
            </View>
          </View>
        ) : null}
      </ScrollView>
    </CommunityGate>
  );
}

const styles = StyleSheet.create({
  view1: {flexDirection: 'row', alignItems: 'center'},
  view2: {borderWidth: 1},
  view3: {flexDirection: 'row'},
});
