/**
 * Contacts (reprend site : CommunityContactsPage.jsx) : demandes reçues et
 * envoyées, contacts, retrait. « Écrire » arrive avec les discussions.
 */

import React, {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {ActivityIndicator, Alert, RefreshControl, ScrollView, View, StyleSheet} from 'react-native';
import {useTranslation} from '@shared/i18n';
import {Text, useTheme} from '@shared/designsystem';
import {communityErrorKey} from '@shared/community';
import {CommunityButton} from '../components/CommunityButton';
import {CommunityGate} from '../components/CommunityGate';
import {CommunityHeader, type CommunityTarget} from '../components/CommunityHeader';
import {CommunityState} from '../components/CommunityState';
import {PersonRow} from '../components/PersonRow';
import {
  acceptRequestAction,
  cancelRequestAction,
  rejectRequestAction,
  removeContactAction,
  type ContactActionResult,
} from '../store/contactActions';
import {contactsStore} from '../store/contactsStore';
import {startDirectChat} from '../store/conversationActions';

type Props = {
  onNavigate: (target: CommunityTarget) => void;
  onOpenMember: (ref: string) => void;
  onOpenChat: (id: string, title: string) => void;
  onOpenFind: () => void;
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

export function CommunityContactsScreen({
  onNavigate,
  onOpenMember,
  onOpenChat,
  onOpenFind,
  onOpenProfile,
  onOpenSubscription,
}: Props) {
  const {t, i18n} = useTranslation();
  const {colors, spacing} = useTheme();
  const state = useSyncExternalStore(
    cb => contactsStore.subscribe(() => cb()),
    () => contactsStore.getState(),
  );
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

  const confirmRemove = (userId: string, name: string) => {
    Alert.alert(t('communityApp.contacts.confirmRemove', {name}), undefined, [
      {text: t('communityApp.contacts.cancel'), style: 'cancel'},
      {
        text: t('communityApp.contacts.confirm'),
        style: 'destructive',
        onPress: () => { run(`rm-${userId}`, () => removeContactAction(userId)); },
      },
    ]);
  };

  const data = state.data;
  const dateFmt = (ms: number) =>
    new Date(ms).toLocaleDateString(i18n.language, {day: 'numeric', month: 'short', year: 'numeric'});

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
        <View style={[styles.view1, {padding: spacing.xl}]} testID="community-contacts-loading">
          <ActivityIndicator color={colors.bluePrimary} />
        </View>
      );
    }
    const {contacts, incoming, outgoing} = data;
    const nothing = contacts.length + incoming.length + outgoing.length === 0;
    const heading = (key: string) => (
      <Text variant="cardTitle" accessibilityRole="header">
        {t(key)}
      </Text>
    );
    const busy = busyKey !== null;
    return (
      <View style={{gap: spacing.lg}}>
        <View style={styles.view2}>
          <CommunityButton
            icon="SearchIcon"
            label={t('communityApp.contacts.find')}
            onPress={onOpenFind}
            testID="community-contacts-find"
          />
        </View>
        {infoKey ? (
          <Text variant="bodySmall" color="secondary" accessibilityRole="alert">
            {t(infoKey)}
          </Text>
        ) : null}
        {feedbackKey ? (
          <Text
            variant="bodySmallStrong"
            color="error"
            accessibilityRole="alert"
            testID="community-contacts-feedback">
            {t(feedbackKey)}
          </Text>
        ) : null}
        {nothing ? (
          <CommunityState
            title={t('communityApp.contacts.emptyTitle')}
            message={t('communityApp.contacts.emptyText')}
            testID="community-contacts-empty"
          />
        ) : null}

        {incoming.length > 0 ? (
          <View style={{gap: spacing.sm}}>
            {heading('communityApp.contacts.requestsIn')}
            {incoming.map(r => (
              <PersonRow
                key={r.relationId}
                peer={r.peer}
                onPress={() => onOpenMember(r.peer.pseudonym || r.peer.userId)}
                testID={`community-request-in-${r.relationId}`}
                actions={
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

        {outgoing.length > 0 ? (
          <View style={{gap: spacing.sm}}>
            {heading('communityApp.contacts.requestsOut')}
            {outgoing.map(r => (
              <PersonRow
                key={r.relationId}
                peer={r.peer}
                onPress={() => onOpenMember(r.peer.pseudonym || r.peer.userId)}
                testID={`community-request-out-${r.relationId}`}
                actions={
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

        {contacts.length > 0 ? (
          <View style={{gap: spacing.sm}}>
            {heading('communityApp.contacts.mine')}
            {contacts.map(c => (
              <PersonRow
                key={c.relationId}
                peer={c.peer}
                subtitle={
                  c.contactSince
                    ? t('communityApp.contacts.since', {date: dateFmt(c.contactSince)})
                    : null
                }
                onPress={() => onOpenMember(c.peer.pseudonym || c.peer.userId)}
                testID={`community-contact-${c.peer.userId}`}
                actions={
                  <>
                    <CommunityButton
                      variant="primary"
                      label={t('communityApp.contacts.write')}
                      onPress={() => { write(c.peer.userId, c.peer.displayName); }}
                      disabled={busy}
                      testID={`community-contact-write-${c.peer.userId}`}
                    />
                    <CommunityButton
                      label={t('communityApp.contacts.remove')}
                      onPress={() => confirmRemove(c.peer.userId, c.peer.displayName)}
                      disabled={busy}
                    />
                  </>
                }
              />
            ))}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <ScrollView
        contentContainerStyle={{padding: spacing.lg, gap: spacing.lg}}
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
        <CommunityHeader variant="page" active="contacts" onNavigate={onNavigate} />
        {renderBody()}
      </ScrollView>
    </CommunityGate>
  );
}

const styles = StyleSheet.create({
  view1: {alignItems: 'center'},
  view2: {flexDirection: 'row'},
});
