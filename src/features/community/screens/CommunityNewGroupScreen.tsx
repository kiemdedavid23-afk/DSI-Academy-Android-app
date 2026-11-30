/**
 * Nouveau groupe (reprend site : CommunityNewGroupPage.jsx). Les contacts sont
 * proposés ; le Worker n'exige pas d'être en contact. La liste des membres est
 * fixée à la création : le groupe ne se gère plus ensuite (rapport §11.5).
 */

import React, {useEffect, useState, useSyncExternalStore} from 'react';
import {ActivityIndicator, Pressable, ScrollView, View, StyleSheet} from 'react-native';
import {Icon, MemberAvatar, Text, TextField, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {communityErrorKey} from '@shared/community';
import {initialsOf} from '@shared/community';
import {refreshAfterImageError} from '@shared/store';
import {CommunityButton} from '../components/CommunityButton';
import {CommunityGate} from '../components/CommunityGate';
import {CommunityState} from '../components/CommunityState';
import {contactsStore} from '../store/contactsStore';
import {createGroupChat, GROUP_TITLE_MAX_LENGTH} from '../store/conversationActions';

type Props = {
  onCreated: (id: string, title: string) => void;
  onOpenFind: () => void;
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

export function CommunityNewGroupScreen({
  onCreated,
  onOpenFind,
  onOpenProfile,
  onOpenSubscription,
}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii, glass} = useTheme();
  const state = useSyncExternalStore(
    cb => contactsStore.subscribe(() => cb()),
    () => contactsStore.getState(),
  );
  const [title, setTitle] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [errorKey, setErrorKey] = useState('');

  useEffect(() => {
    contactsStore.load();
  }, []);

  const toggle = (userId: string) =>
    setSelected(cur => (cur.includes(userId) ? cur.filter(x => x !== userId) : [...cur, userId]));

  const submit = async () => {
    const name = title.trim();
    if (!name) {
      setErrorKey('communityApp.groups.titleRequired');
      return;
    }
    if (selected.length === 0) {
      setErrorKey('communityApp.groups.membersRequired');
      return;
    }
    setSaving(true);
    setErrorKey('');
    try {
      const res = await createGroupChat(name, selected);
      if (!res.ok) {
        setErrorKey(res.errorKey);
        return;
      }
      onCreated(res.id, name);
    } finally {
      setSaving(false);
    }
  };

  const renderContacts = () => {
    if (!state.data) {
      return state.status === 'error' ? (
        <CommunityState
          alert
          title={t('communityApp.errors.title')}
          message={t(communityErrorKey(state.error))}
          actionLabel={t('common.retry')}
          onAction={() => { contactsStore.load({force: true}); }}
        />
      ) : (
        <ActivityIndicator color={colors.bluePrimary} />
      );
    }
    if (state.data.contacts.length === 0) {
      return (
        <CommunityState
          title={t('communityApp.groups.noContactsTitle')}
          message={t('communityApp.groups.noContactsText')}
          actionLabel={t('communityApp.actions.findMember')}
          onAction={onOpenFind}
          testID="community-newgroup-nocontacts"
        />
      );
    }
    return (
      <View style={{gap: spacing.sm}}>
        {state.data.contacts.map(c => {
          const on = selected.includes(c.peer.userId);
          return (
            <Pressable
              key={c.relationId}
              onPress={() => toggle(c.peer.userId)}
              accessibilityRole="checkbox"
              accessibilityState={{checked: on}}
              testID={`community-newgroup-contact-${c.peer.userId}`}
              style={[
                styles.pressable1,
                {gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.lg, borderColor: glass.border, backgroundColor: glass.bg},
              ]}>
              <View
                style={[
                  styles.view2,
                  on ? {backgroundColor: colors.goldPrestige} : styles.view1,
                  {borderColor: colors.goldPrestige},
                ]}>
                {on ? <Icon name="CheckIcon" size={14} color={colors.bgDarkPremium} /> : null}
              </View>
              <MemberAvatar
                initials={initialsOf(c.peer.displayName)}
                size="sm"
                src={c.peer.avatarThumbUrl ?? c.peer.avatarUrl}
                onImageError={refreshAfterImageError}
              />
              <View style={styles.view3}>
                <Text variant="bodyStrong">{c.peer.displayName}</Text>
                <Text variant="captionStrong" color="gold">
                  {c.peer.publicPseudonym}
                </Text>
              </View>
            </Pressable>
          );
        })}
        <Text variant="bodySmall" color="secondary" accessibilityLiveRegion="polite">
          {t('communityApp.groups.selectedCount', {count: selected.length})}
        </Text>
      </View>
    );
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{padding: spacing.lg, gap: spacing.md}}
        testID="screen-community-newgroup">
        <TextField
          label={t('communityApp.groups.titleLabel')}
          value={title}
          onChangeText={setTitle}
          maxLength={GROUP_TITLE_MAX_LENGTH}
          disabled={saving}
          testID="community-newgroup-title"
        />
        <Text variant="label" color="secondary" accessibilityRole="header">
          {t('communityApp.groups.membersLabel')}
        </Text>
        <Text variant="bodySmall" color="secondary">
          {t('communityApp.groups.note')}
        </Text>
        {renderContacts()}
        {errorKey ? (
          <Text
            variant="bodySmallStrong"
            color="error"
            accessibilityRole="alert"
            testID="community-newgroup-error">
            {t(errorKey, {max: GROUP_TITLE_MAX_LENGTH})}
          </Text>
        ) : null}
        <View style={styles.view4}>
          <CommunityButton
            variant="primary"
            label={saving ? t('communityApp.groups.creating') : t('communityApp.groups.submit')}
            onPress={() => { submit(); }}
            disabled={saving}
            testID="community-newgroup-submit"
          />
        </View>
      </ScrollView>
    </CommunityGate>
  );
}

const styles = StyleSheet.create({
  pressable1: {minHeight: 56, flexDirection: 'row', alignItems: 'center', borderWidth: 1},
  view1: {backgroundColor: 'transparent'},
  view2: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
    borderWidth: 2,
  },
  view3: {flex: 1, gap: 2},
  view4: {flexDirection: 'row'},
});
