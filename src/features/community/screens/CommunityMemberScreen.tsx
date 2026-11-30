/**
 * Fiche d'un membre (reprend site : CommunityMemberPage.jsx) : photo ronde (touchez
 * pour agrandir), nom, état, tuiles d'action, confirmation dans la page, carte
 * d'infos avec copie du pseudonyme, menu « Plus d'actions » (retirer, bloquer).
 * Aucune donnée privée. `blocked.byThem` n'est jamais affiché (décision D7).
 * Écrire arrive ici ; Appeler suivra avec les appels.
 */

import React, {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {ActivityIndicator, ImageBackground, Pressable, ScrollView, View} from 'react-native';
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
import {startDirectChat} from '../store/conversationActions';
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
    void memberDirectory.loadCard(ref);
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
        <View style={{padding: spacing.xl, alignItems: 'center'}} testID="community-member-loading">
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
            onAction={() => void memberDirectory.loadCard(ref)}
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

    // Tuiles : l'action principale d'abord, puis Copier.
    const tiles: Tile[] = [];
    if (self) {
      tiles.push({
        id: 'edit',
        icon: 'UserIcon',
        label: t('communityApp.member.editProfileShort'),
        onPress: onOpenProfile,
      });
    } else if (blockedByMe) {
      tiles.push({
        id: 'unblock',
        icon: 'ShieldIcon',
        label: t('communityApp.member.unblock'),
        onPress: () => void run(() => unblockMemberAction(member.userId)),
      });
    } else if (status === 'ACCEPTED') {
      tiles.push({
        id: 'write',
        icon: 'UserIcon',
        label: t('communityApp.member.tileMessage'),
        onPress: () => void write(member.userId, member.displayName),
      });
    } else if (status === 'NONE') {
      tiles.push({
        id: 'add',
        icon: 'PlusIcon',
        label: t('communityApp.member.tileAdd'),
        onPress: () => void run(() => requestContactAction(member.userId)),
      });
    } else if (status === 'PENDING_INCOMING' && relationId) {
      tiles.push({
        id: 'accept',
        icon: 'CheckIcon',
        label: t('communityApp.member.accept'),
        onPress: () => void run(() => acceptRequestAction(relationId)),
      });
      tiles.push({
        id: 'reject',
        icon: 'CloseIcon',
        label: t('communityApp.member.reject'),
        onPress: () => void run(() => rejectRequestAction(relationId)),
      });
    } else if (status === 'PENDING_OUTGOING' && relationId) {
      tiles.push({
        id: 'cancel',
        icon: 'CloseIcon',
        label: t('communityApp.member.cancelRequest'),
        onPress: () => void run(() => cancelRequestAction(relationId)),
      });
    }
    if (handle) {
      tiles.push({
        id: 'copy',
        icon: copied ? 'CheckIcon' : 'CopyIcon',
        label: copied ? t('communityApp.member.copied') : t('communityApp.member.copy'),
        onPress: () => copy(handle),
      });
    }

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
                void run(() => unblockMemberAction(member.userId));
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
        style={{
          alignItems: onPhoto ? 'stretch' : 'center',
          justifyContent: 'flex-end',
          gap: spacing.md,
          padding: spacing.lg,
          minHeight: onPhoto ? 460 : undefined,
        }}>
        {menuItems.length > 0 ? (
          <View
            style={{
              flexDirection: 'row',
              justifyContent: onPhoto ? 'space-between' : 'flex-end',
              ...(onPhoto ? {position: 'absolute', top: spacing.lg, left: spacing.lg, right: spacing.lg} : null),
            }}>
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
              <Icon name="MenuIcon" size={20} color={onPhoto ? colors.onPhotoIcon : colors.textPrimary} />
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

        <View style={{alignItems: onPhoto ? 'flex-start' : 'center', gap: 2}}>
          <Text variant="greeting" color={onPhoto ? 'onDark' : 'primary'} style={{textAlign: onPhoto ? 'left' : 'center'}}>
            {member.displayName}
          </Text>
          {statusLabel ? (
            <Text variant="bodySmall" color={onPhoto ? 'onDark' : 'secondary'} style={onPhoto ? {opacity: 0.85} : undefined}>
              {statusLabel}
            </Text>
          ) : null}
        </View>

        {tiles.length > 0 ? (
          <View style={{flexDirection: 'row', gap: spacing.sm}}>
            {tiles.map(tile => (
              <Pressable
                key={tile.id}
                onPress={tile.onPress}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={tile.label}
                testID={`community-member-tile-${tile.id}`}
                style={{
                  flex: 1,
                  minHeight: 76,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: spacing.xs,
                  paddingHorizontal: spacing.xs,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: onPhoto ? colors.onPhotoBorder : colors.borderLight,
                  backgroundColor: onPhoto ? colors.onPhotoScrim : colors.bgSurface,
                  opacity: busy ? 0.6 : 1,
                }}>
                <Icon name={tile.icon} size={22} color={onPhoto ? colors.onPhotoIcon : colors.textPrimary} />
                <Text variant="captionStrong" color={onPhoto ? 'onDark' : 'primary'} style={{textAlign: 'center'}}>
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

        <View style={{padding: spacing.lg, paddingTop: 0, gap: spacing.md}}>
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
                void run(() =>
                  confirm === 'block'
                    ? blockMemberAction(member.userId)
                    : removeContactAction(member.userId),
                )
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
            style={{
              paddingHorizontal: spacing.lg,
              borderRadius: radii.lg,
              borderWidth: 1,
              borderColor: colors.borderLight,
              backgroundColor: colors.bgSurface,
            }}>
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
                    style={{width: 44, height: 44, alignItems: 'center', justifyContent: 'center'}}>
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
            <View style={{flexDirection: 'row'}}>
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
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
        paddingVertical: spacing.md,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.borderLight,
      }}>
      <View style={{flex: 1}}>
        <Text variant="body">{value}</Text>
        <Text variant="caption" color="muted">
          {label}
        </Text>
      </View>
      {right}
    </View>
  );
}
