/**
 * Fiche d'un membre (reprend site : CommunityMemberPage.jsx) : photo ronde (touchez
 * pour agrandir), nom, état, tuiles d'action, confirmation dans la page, carte
 * d'infos avec copie du pseudonyme, menu « Plus d'actions » (retirer, bloquer).
 * Aucune donnée privée. `blocked.byThem` n'est jamais affiché (décision D7).
 * Écrire et Appeler (maquette, voir store/callActions) sont réservés aux contacts.
 */

import React, {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {ActivityIndicator, ImageBackground, Pressable, ScrollView, View, StyleSheet} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import {
  Icon,
  MemberAvatar,
  Scrim,
  Text,
  useTheme,
  type IconName,
} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {initialsOf} from '@shared/community';
import {refreshAfterImageError} from '@shared/store';
import {CommunityButton} from '../components/CommunityButton';
import {CommunityConfirm} from '../components/CommunityConfirm';
import {CommunityGate} from '../components/CommunityGate';
import {CommunitySheet, type SheetItem} from '../components/CommunitySheet';
import {CommunityState} from '../components/CommunityState';
import {
  acceptRequestAction,
  blockMemberAction,
  cancelRequestAction,
  rejectRequestAction,
  removeContactAction,
  requestContactAction,
  unblockMemberAction,
  type ContactActionResult,
} from '../store/contactActions';
import {startCallAction} from '../store/callActions';
import {startDirectChat} from '../store/conversationActions';
import {memberTileIds, type MemberTileId} from '../store/memberTiles';
import {memberDirectory} from '../store/memberDirectoryStore';

type Props = {
  /** Identifiant DSI ou pseudonyme (avec ou sans @). */
  memberRef: string;
  onOpenChat: (id: string, title: string) => void;
  onOpenProfile: () => void;
  onOpenSubscription: () => void;
};

type Tile = {id: string; icon: IconName; label: string; onPress: () => void};

export function CommunityMemberScreen({
  memberRef,
  onOpenChat,
  onOpenProfile,
  onOpenSubscription,
}: Props) {
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const ref = memberRef.replace(/^@+/, '');
  const {cards} = useSyncExternalStore(
    cb => memberDirectory.subscribe(cb),
    () => memberDirectory.getState(),
  );
  const entry = cards[ref];
  const [busy, setBusy] = useState(false);
  const [feedbackKey, setFeedbackKey] = useState('');
  const [infoKey, setInfoKey] = useState('');
  const [confirm, setConfirm] = useState<'block' | 'remove' | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    memberDirectory.loadCard(ref);
  }, [ref]);

  useEffect(
    () => () => {
      if (copyTimer.current) {
        clearTimeout(copyTimer.current);
      }
    },
    [],
  );

  const run = async (fn: () => Promise<ContactActionResult>) => {
    if (busy) {
      return;
    }
    setBusy(true);
    setFeedbackKey('');
    setInfoKey('');
    setConfirm(null);
    try {
      const res = await fn();
      if (!res.ok) {
        setFeedbackKey(res.errorKey);
        return;
      }
      if (res.infoKey) {
        setInfoKey(res.infoKey);
      }
      await memberDirectory.loadCard(ref, {silent: true});
    } finally {
      setBusy(false);
    }
  };

  /** Écrire : ouvre (ou crée) la discussion privée, une seule par paire. */
  const write = async (userId: string, name: string) => {
    if (busy) {
      return;
    }
    setBusy(true);
    setFeedbackKey('');
    setInfoKey('');
    try {
      const res = await startDirectChat(userId);
      if (!res.ok) {
        setFeedbackKey(res.errorKey);
        return;
      }
      onOpenChat(res.id, name);
    } finally {
      setBusy(false);
    }
  };

  /** Appeler : point d'entrée unique (store/callActions), en maquette pour l'instant. */
  const call = async (userId: string) => {
    if (busy) {
      return;
    }
    setFeedbackKey('');
    setInfoKey('');
    const res = await startCallAction(userId, 'audio');
    if (!res.ok) {
      setFeedbackKey(res.errorKey);
    }
  };

  const copy = (value: string) => {
    try {
      Clipboard.setString(value);
      setCopied(true);
      if (copyTimer.current) {
        clearTimeout(copyTimer.current);
      }
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const renderBody = () => {
    if (!entry || entry.status === 'loading') {
      return (
        <View style={[styles.view1, {padding: spacing.xl}]} testID="community-member-loading">
          <ActivityIndicator color={colors.bluePrimary} />
        </View>
      );
    }
    if (entry.status === 'notFound') {
      return (
        <View style={{padding: spacing.lg}}>
          <CommunityState
            title={t('communityApp.member.notFound')}
            testID="community-member-notfound"
          />
        </View>
      );
    }
    if (entry.status === 'error' || !entry.card) {
      return (
        <View style={{padding: spacing.lg}}>
          <CommunityState
            alert
            title={t('communityApp.errors.title')}
            message={t(entry.errorKey ?? 'communityApp.errors.generic')}
            actionLabel={t('common.retry')}
            onAction={() => { memberDirectory.loadCard(ref); }}
            testID="community-member-error"
          />
        </View>
      );
    }
    const {member, self, contact, blockedByMe} = entry.card;
    const status = contact?.status ?? 'NONE';
    const statusLabel = self
      ? t('communityApp.member.statusSelf')
      : {
          NONE: t('communityApp.member.statusMember'),
          PENDING_OUTGOING: t('communityApp.member.status.pendingOutgoing'),
          PENDING_INCOMING: t('communityApp.member.status.pendingIncoming'),
          ACCEPTED: t('communityApp.member.status.accepted'),
        }[status];
    const relationId = contact?.relationId ?? null;
    const handle = member.publicPseudonym || (member.pseudonym ? `@${member.pseudonym}` : '');
    const photo = member.avatarUrl ?? member.avatarThumbUrl ?? null;
    const showPhoto = expanded && Boolean(photo);

    // Tuiles : les boutons viennent de memberTileIds (selon la relation).
    const tileById: Record<MemberTileId, Tile> = {
      edit: {
        id: 'edit',
        icon: 'UserIcon',
        label: t('communityApp.member.editProfileShort'),
        onPress: onOpenProfile,
      },
      unblock: {
        id: 'unblock',
        icon: 'ShieldIcon',
        label: t('communityApp.member.unblock'),
        onPress: () => { run(() => unblockMemberAction(member.userId)); },
      },
      write: {
        id: 'write',
        icon: 'ChatIcon',
        label: t('communityApp.member.tileMessage'),
        onPress: () => { write(member.userId, member.displayName); },
      },
      call: {
        id: 'call',
        icon: 'PhoneIcon',
        label: t('communityApp.member.tileCall'),
        onPress: () => { call(member.userId); },
      },
      add: {
        id: 'add',
        icon: 'PlusIcon',
        label: t('communityApp.member.tileAdd'),
        onPress: () => { run(() => requestContactAction(member.userId)); },
      },
      accept: {
        id: 'accept',
        icon: 'CheckIcon',
        label: t('communityApp.member.accept'),
        onPress: () => { run(() => acceptRequestAction(relationId ?? '')); },
      },
      reject: {
        id: 'reject',
        icon: 'CloseIcon',
        label: t('communityApp.member.reject'),
        onPress: () => { run(() => rejectRequestAction(relationId ?? '')); },
      },
      cancel: {
        id: 'cancel',
        icon: 'CloseIcon',
        label: t('communityApp.member.cancelRequest'),
        onPress: () => { run(() => cancelRequestAction(relationId ?? '')); },
      },
      copy: {
        id: 'copy',
        icon: copied ? 'CheckIcon' : 'CopyIcon',
        label: copied ? t('communityApp.member.copied') : t('communityApp.member.copy'),
        onPress: () => copy(handle),
      },
    };
    const tiles: Tile[] = memberTileIds({
      self,
      blockedByMe,
      status,
      hasRelationId: Boolean(relationId),
      hasHandle: Boolean(handle),
    }).map(id => tileById[id]);

    const menuItems: SheetItem[] = [];
    if (!self) {
      if (status === 'ACCEPTED' && !blockedByMe) {
        menuItems.push({
          id: 'remove',
          label: t('communityApp.member.remove'),
          icon: 'CloseIcon',
          onPress: () => {
            setMenuOpen(false);
            setConfirm('remove');
          },
        });
      }
      menuItems.push(
        blockedByMe
          ? {
              id: 'unblock',
              label: t('communityApp.member.unblock'),
              icon: 'ShieldIcon',
              onPress: () => {
                setMenuOpen(false);
                run(() => unblockMemberAction(member.userId));
              },
            }
          : {
              id: 'block',
              label: t('communityApp.member.block'),
              icon: 'ShieldIcon',
              danger: true,
              onPress: () => {
                setMenuOpen(false);
                setConfirm('block');
              },
            },
      );
    }

    const onPhoto = showPhoto;
    const roundBtn = {
      width: 44,
      height: 44,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      borderRadius: radii.round,
      borderWidth: 1,
      borderColor: onPhoto ? colors.onPhotoBorder : colors.borderLight,
      backgroundColor: onPhoto ? colors.onPhotoScrim : colors.bgSurface,
    };

    const heroInner = (
      <View
        style={[
          styles.view4,
          onPhoto ? styles.view2 : styles.view1,
          onPhoto ? styles.view3 : {minHeight: undefined},
          {gap: spacing.md, padding: spacing.lg},
        ]}>
        {menuItems.length > 0 ? (
          <View
            style={[
              styles.menuRow,
              onPhoto ? styles.menuRowOnPhoto : styles.menuRowPlain,
              onPhoto ? [styles.menuRowPinned, {top: spacing.lg, left: spacing.lg, right: spacing.lg}] : null,
            ]}>
            {onPhoto ? (
              <Pressable
                onPress={() => setExpanded(false)}
                accessibilityRole="button"
                accessibilityLabel={t('communityApp.actions.close')}
                style={roundBtn}>
                <Icon name="XIcon" size={20} color={colors.onPhotoIcon} />
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => setMenuOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t('communityApp.member.more')}
              testID="community-member-more"
              style={roundBtn}>
              <Icon name="MoreIcon" size={20} color={onPhoto ? colors.onPhotoIcon : colors.textPrimary} />
            </Pressable>
          </View>
        ) : null}

        {!onPhoto ? (
          <Pressable
            onPress={() => photo && setExpanded(true)}
            disabled={!photo}
            accessibilityRole={photo ? 'button' : undefined}
            accessibilityLabel={photo ? t('communityApp.member.expandPhoto') : undefined}
            testID="community-member-photo">
            <MemberAvatar
              initials={initialsOf(member.displayName)}
              size="lg"
              src={photo}
              onImageError={refreshAfterImageError}
            />
          </Pressable>
        ) : null}

        <View style={[styles.view6, onPhoto ? styles.view5 : styles.view1]}>
          <Text variant="greeting" color={onPhoto ? 'onDark' : 'primary'} style={onPhoto ? styles.text1 : styles.text2}>
            {member.displayName}
          </Text>
          {statusLabel ? (
            <Text variant="bodySmall" color={onPhoto ? 'onDark' : 'secondary'} style={onPhoto ? styles.text3 : undefined}>
              {statusLabel}
            </Text>
          ) : null}
        </View>

        {tiles.length > 0 ? (
          <View style={[styles.view7, {gap: spacing.sm}]}>
            {tiles.map(tile => (
              <Pressable
                key={tile.id}
                onPress={tile.onPress}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={tile.label}
                testID={`community-member-tile-${tile.id}`}
                style={[
                  styles.pressable3,
                  busy ? styles.pressable1 : styles.pressable2,
                  {gap: spacing.xs, paddingHorizontal: spacing.xs, borderColor: onPhoto ? colors.onPhotoBorder : colors.borderLight, backgroundColor: onPhoto ? colors.onPhotoScrim : colors.bgSurface},
                ]}>
                <Icon name={tile.icon} size={22} color={onPhoto ? colors.onPhotoIcon : colors.textPrimary} />
                <Text variant="captionStrong" color={onPhoto ? 'onDark' : 'primary'} style={styles.text2}>
                  {tile.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    );

    return (
      <View testID="community-member-ready">
        {showPhoto ? (
          <ImageBackground
            source={{uri: photo as string}}
            onError={() => setExpanded(false)}
            style={{backgroundColor: colors.bgDarkPremium}}>
            <Scrim from={0.45} to={0.78} />
            {heroInner}
          </ImageBackground>
        ) : (
          heroInner
        )}

        <View style={[styles.view8, {padding: spacing.lg, gap: spacing.md}]}>
          {confirm ? (
            <CommunityConfirm
              message={t(
                confirm === 'block'
                  ? 'communityApp.member.confirmBlock'
                  : 'communityApp.member.confirmRemove',
                {name: member.displayName},
              )}
              disabled={busy}
              onCancel={() => setConfirm(null)}
              onConfirm={() =>
                { run(() =>
                  confirm === 'block'
                    ? blockMemberAction(member.userId)
                    : removeContactAction(member.userId),
                ); }
              }
              testID="community-member-confirm"
            />
          ) : null}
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
              testID="community-member-feedback">
              {t(feedbackKey)}
            </Text>
          ) : null}
          {blockedByMe && !self ? (
            <Text variant="bodySmall" color="secondary">
              {t('communityApp.member.blockedByMe')}
            </Text>
          ) : null}

          <View
            style={[
              styles.view9,
              {paddingHorizontal: spacing.lg, borderRadius: radii.lg, borderColor: colors.borderLight, backgroundColor: colors.bgSurface},
            ]}>
            {handle ? (
              <InfoRow
                label={t('communityApp.member.pseudonymLabel')}
                value={handle}
                last={self}
                right={
                  <Pressable
                    onPress={() => copy(handle)}
                    accessibilityRole="button"
                    accessibilityLabel={t('communityApp.member.copy')}
                    style={styles.pressable4}>
                    <Icon
                      name={copied ? 'CheckIcon' : 'CopyIcon'}
                      size={20}
                      color={colors.textSecondary}
                    />
                  </Pressable>
                }
              />
            ) : null}
            {!self ? (
              <InfoRow label={t('communityApp.member.contactLabel')} value={statusLabel} last />
            ) : null}
          </View>

          {self ? (
            <View style={styles.view7}>
              <CommunityButton
                label={t('communityApp.member.editProfile')}
                onPress={onOpenProfile}
              />
            </View>
          ) : null}
        </View>

        <CommunitySheet
          visible={menuOpen}
          title={member.displayName}
          items={menuItems}
          onClose={() => setMenuOpen(false)}
          testID="community-member-menu"
        />
      </View>
    );
  };

  return (
    <CommunityGate onOpenProfile={onOpenProfile} onOpenSubscription={onOpenSubscription}>
      <ScrollView testID="screen-community-member">{renderBody()}</ScrollView>
    </CommunityGate>
  );
}

/** Ligne de la carte d'infos (site : .cmm-row) : valeur au-dessus du libellé. */
function InfoRow({
  label,
  value,
  right,
  last = false,
}: {
  label: string;
  value: string;
  right?: React.ReactNode;
  last?: boolean;
}) {
  const {colors, spacing} = useTheme();
  return (
    <View
      style={[
        styles.view12,
        last ? styles.view10 : styles.view11,
        {gap: spacing.md, paddingVertical: spacing.md, borderBottomColor: colors.borderLight},
      ]}>
      <View style={styles.view13}>
        <Text variant="body">{value}</Text>
        <Text variant="caption" color="muted">
          {label}
        </Text>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  menuRow: {flexDirection: 'row'},
  menuRowOnPhoto: {justifyContent: 'space-between'},
  menuRowPlain: {justifyContent: 'flex-end'},
  menuRowPinned: {position: 'absolute'},
  view1: {alignItems: 'center'},
  view2: {alignItems: 'stretch'},
  view3: {minHeight: 460},
  view4: {justifyContent: 'flex-end'},
  view5: {alignItems: 'flex-start'},
  view6: {gap: 2},
  text1: {textAlign: 'left'},
  text2: {textAlign: 'center'},
  text3: {opacity: 0.85},
  view7: {flexDirection: 'row'},
  pressable1: {opacity: 0.6},
  pressable2: {opacity: 1},
  pressable3: {
    flex: 1,
    minHeight: 76,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
  },
  view8: {paddingTop: 0},
  view9: {borderWidth: 1},
  pressable4: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  view10: {borderBottomWidth: 0},
  view11: {borderBottomWidth: 1},
  view12: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  view13: {flex: 1},
});
