/**
 * Nouvelle discussion (remplace l'ancien onglet Contacts ; reprend site : CommunityContactsPage.jsx).
 * Ouvert par le bouton « + » des Discussions. En haut : Nouveau groupe, Nouveau contact
 * (trouver un membre), Nouvel espace. Dessous : demandes reçues et envoyées, puis la liste des
 * contacts : toucher un contact ouvre la discussion avec lui, toucher sa photo ouvre sa fiche.
 * Le retrait d'un contact se fait depuis sa fiche (menu « Plus d'actions »).
 * La route de pile garde le nom « Contacts » : les notifications de contact y mènent.
 */

import React, {useEffect, useMemo, useRef, useState, useSyncExternalStore} from 'react';
import {ActivityIndicator, Pressable, RefreshControl, ScrollView, View, StyleSheet} from 'react-native';
import type {CommunityPeer} from '../store/communityTypes';
import {Icon, MemberAvatar, Text, touch, useTheme, type IconName} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {communityErrorKey, initialsOf} from '@shared/community';
import {refreshAfterImageError} from '@shared/store';
import {CommunityButton} from '../components/CommunityButton';
import {CommunityGate} from '../components/CommunityGate';
import type {CommunityTarget} from '../components/CommunityHeader';
import {CommunitySearch} from '../components/CommunitySearch';
import {CommunityState} from '../components/CommunityState';
import {
  acceptRequestAction,
  cancelRequestAction,
  rejectRequestAction,
  type ContactActionResult,
} from '../store/contactActions';
import {contactsStore} from '../store/contactsStore';
import {startDirectChat} from '../store/conversationActions';

type Props = {
  onNavigate: (target: CommunityTarget) => void;
  onOpenMember: (ref: string) => void;
  onOpenChat: (id: string, title: string) => void;
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

const BADGE = 48;
const AVATAR_SM = 44;

function ActionRow({
  icon,
  label,
  onPress,
  testID,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  testID: string;
}) {
  const {colors, spacing, radii} = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      testID={testID}
      style={({pressed}) => [
        styles.row,
        {gap: spacing.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, borderRadius: radii.md, backgroundColor: pressed ? colors.bgSurfaceAlt : 'transparent'},
      ]}>
      <View style={[styles.badge, {borderColor: colors.goldBorder, backgroundColor: colors.bgDarkPremium}]}>
        <Icon name={icon} size={22} color={colors.goldPrestige} />
      </View>
      <Text variant="bodyStrong" style={styles.grow}>
        {label}
      </Text>
    </Pressable>
  );
}

function PersonLine({
  peer,
  onPress,
  onPressAvatar,
  extra,
  testID,
}: {
  peer: CommunityPeer;
  onPress?: () => void;
  onPressAvatar: () => void;
  extra?: React.ReactNode;
  testID: string;
}) {
  const {colors, spacing, radii} = useTheme();
  // Les boutons d'une demande s'alignent sous le nom, après l'avatar.
  const indent = AVATAR_SM + spacing.md;
  return (
    <View testID={testID} style={{paddingVertical: spacing.xs}}>
      <View style={[styles.row, {gap: spacing.md}]}>
        <Pressable
          onPress={onPressAvatar}
          accessibilityRole="button"
          accessibilityLabel={`${peer.displayName} ${peer.publicPseudonym}`}
          hitSlop={6}>
          <MemberAvatar
            initials={initialsOf(peer.displayName)}
            size="sm"
            src={peer.avatarThumbUrl ?? peer.avatarUrl}
            onImageError={refreshAfterImageError}
          />
        </Pressable>
        <Pressable
          onPress={onPress}
          disabled={!onPress}
          accessibilityRole={onPress ? 'button' : undefined}
          style={({pressed}) => [
            styles.grow,
            {minHeight: touch.min, justifyContent: 'center', paddingHorizontal: spacing.sm, borderRadius: radii.md, backgroundColor: pressed && onPress ? colors.bgSurfaceAlt : 'transparent'},
          ]}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {peer.displayName}
          </Text>
          <Text variant="bodySmall" color="secondary" numberOfLines={1}>
            {peer.publicPseudonym}
          </Text>
        </Pressable>
      </View>
      {extra ? <View style={[styles.extra, {gap: spacing.sm, marginLeft: indent, marginTop: spacing.xs}]}>{extra}</View> : null}
    </View>
  );
}

export function CommunityNewChatScreen({
  onNavigate,
  onOpenMember,
  onOpenChat,
  onOpenProfile,
  onOpenSubscription,
}: Props) {
  const {t} = useTranslation();
  const {colors, spacing} = useTheme();
  const state = useSyncExternalStore(
    cb => contactsStore.subscribe(() => cb()),
    () => contactsStore.getState(),
  );
  const [query, setQuery] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedbackKey, setFeedbackKey] = useState('');
  const [infoKey, setInfoKey] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    contactsStore.load({force: true});
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = async (key: string, fn: () => Promise<ContactActionResult>) => {
    if (busyKey) {
      return;
    }
    setBusyKey(key);
    setFeedbackKey('');
    setInfoKey('');
    const res = await fn();
    if (!mounted.current) {
      return;
    }
    setBusyKey(null);
    if (!res.ok) {
      setFeedbackKey(res.errorKey);
    } else if (res.infoKey) {
      setInfoKey(res.infoKey);
    }
  };

  const write = async (userId: string, name: string) => {
    if (busyKey) {
      return;
    }
    setBusyKey(`write-${userId}`);
    setFeedbackKey('');
    setInfoKey('');
    const res = await startDirectChat(userId);
    if (!mounted.current) {
      return;
    }
    setBusyKey(null);
    if (!res.ok) {
      setFeedbackKey(res.errorKey);
      return;
    }
    onOpenChat(res.id, name);
  };

  const data = state.data;
  const q = query.trim().toLowerCase();
  const contacts = useMemo(() => {
    const all = data?.contacts ?? [];
    return q
      ? all.filter(c => c.peer.displayName.toLowerCase().includes(q) || c.peer.pseudonym.toLowerCase().includes(q))
      : all;
  }, [data, q]);

  const section = (label: string) => (
    <Text variant="label" color="muted" accessibilityRole="header" style={{paddingHorizontal: spacing.sm, paddingTop: spacing.sm}}>
      {label}
    </Text>
  );

  const renderBody = () => {
    if (!data) {
      if (state.status === 'error') {
        return (
          <CommunityState
            alert
            title={t('communityApp.errors.title')}
            message={t(communityErrorKey(state.error))}
            actionLabel={t('common.retry')}
            onAction={() => { contactsStore.load({force: true}); }}
            testID="community-contacts-error"
          />
        );
      }
      return (
        <View style={[styles.center, {padding: spacing.xl}]} testID="community-contacts-loading">
          <ActivityIndicator color={colors.bluePrimary} />
        </View>
      );
    }
    const {incoming, outgoing} = data;
    const busy = busyKey !== null;
    const nothing = data.contacts.length + incoming.length + outgoing.length === 0;
    return (
      <>
        {infoKey ? (
          <Text variant="bodySmall" color="secondary" accessibilityRole="alert">
            {t(infoKey)}
          </Text>
        ) : null}
        {feedbackKey ? (
          <Text variant="bodySmallStrong" color="error" accessibilityRole="alert" testID="community-contacts-feedback">
            {t(feedbackKey)}
          </Text>
        ) : null}

        {!q && incoming.length > 0 ? (
          <View>
            {section(t('communityApp.contacts.requestsIn'))}
            {incoming.map(r => (
              <PersonLine
                key={r.relationId}
                peer={r.peer}
                onPressAvatar={() => onOpenMember(r.peer.pseudonym || r.peer.userId)}
                onPress={() => onOpenMember(r.peer.pseudonym || r.peer.userId)}
                testID={`community-request-in-${r.relationId}`}
                extra={
                  <>
                    <CommunityButton
                      variant="primary"
                      label={t('communityApp.contacts.accept')}
                      onPress={() => run(`a-${r.relationId}`, () => acceptRequestAction(r.relationId))}
                      disabled={busy}
                    />
                    <CommunityButton
                      label={t('communityApp.contacts.reject')}
                      onPress={() => run(`r-${r.relationId}`, () => rejectRequestAction(r.relationId))}
                      disabled={busy}
                    />
                  </>
                }
              />
            ))}
          </View>
        ) : null}

        {!q && outgoing.length > 0 ? (
          <View>
            {section(t('communityApp.contacts.requestsOut'))}
            {outgoing.map(r => (
              <PersonLine
                key={r.relationId}
                peer={r.peer}
                onPressAvatar={() => onOpenMember(r.peer.pseudonym || r.peer.userId)}
                onPress={() => onOpenMember(r.peer.pseudonym || r.peer.userId)}
                testID={`community-request-out-${r.relationId}`}
                extra={
                  <CommunityButton
                    label={t('communityApp.contacts.cancelRequest')}
                    onPress={() => run(`c-${r.relationId}`, () => cancelRequestAction(r.relationId))}
                    disabled={busy}
                  />
                }
              />
            ))}
          </View>
        ) : null}

        {nothing ? (
          <CommunityState
            title={t('communityApp.contacts.emptyTitle')}
            message={t('communityApp.contacts.emptyText')}
            testID="community-contacts-empty"
          />
        ) : contacts.length > 0 ? (
          <View>
            {section(t('communityApp.newChat.contactsCount', {count: contacts.length}))}
            {contacts.map(c => (
              <PersonLine
                key={c.relationId}
                peer={c.peer}
                onPressAvatar={() => onOpenMember(c.peer.pseudonym || c.peer.userId)}
                onPress={busy ? undefined : () => { write(c.peer.userId, c.peer.displayName); }}
                testID={`community-contact-${c.peer.userId}`}
              />
            ))}
          </View>
        ) : q ? (
          <CommunityState title={t('communityApp.newChat.noMatch')} testID="community-contacts-nomatch" />
        ) : null}
      </>
    );
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{padding: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.md}}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await contactsStore.load({force: true});
              if (mounted.current) {
                setRefreshing(false);
              }
            }}
          />
        }
        testID="screen-community-contacts">
        <View style={styles.searchRow}>
          <CommunitySearch
            value={query}
            onChangeText={setQuery}
            placeholder={t('communityApp.newChat.searchPlaceholder')}
            testID="community-contacts-search"
          />
        </View>
        {!q ? (
          <View>
            <ActionRow
              icon="UserIcon"
              label={t('communityApp.newChat.newGroup')}
              onPress={() => onNavigate('newGroup')}
              testID="community-newchat-group"
            />
            <ActionRow
              icon="SearchIcon"
              label={t('communityApp.newChat.newContact')}
              onPress={() => onNavigate('find')}
              testID="community-newchat-contact"
            />
            <ActionRow
              icon="PlusIcon"
              label={t('communityApp.newChat.newSpace')}
              onPress={() => onNavigate('newSpace')}
              testID="community-newchat-space"
            />
          </View>
        ) : null}
        {renderBody()}
      </ScrollView>
    </CommunityGate>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center'},
  grow: {flex: 1},
  center: {alignItems: 'center'},
  searchRow: {flexDirection: 'row'},
  extra: {flexDirection: 'row', flexWrap: 'wrap'},
  badge: {width: BADGE, height: BADGE, borderRadius: BADGE / 2, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
});
