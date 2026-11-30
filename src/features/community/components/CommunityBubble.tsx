/**
 * Bulle de message : couleurs, taille du texte et arrondi viennent des réglages
 * d'affichage des discussions (thème choisi dans « Paramètres des échanges »).
 *
 * Les messages d'un même auteur se regroupent : l'écart entre deux bulles du groupe est
 * réduit, le nom de l'auteur n'apparaît que sur la première, la queue (coin droit) que sur
 * la dernière. Dans un groupe, l'avatar de l'auteur se place à côté de la dernière bulle.
 */

import React from 'react';
import {Image, View, StyleSheet} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';
import {initialsOf} from '@shared/community';
import {refreshAfterImageError} from '@shared/store';
import type {CommunityPeer} from '../store/communityTypes';
import {useChatTheme} from '../store/chatThemeStore';

const SENDER_AVATAR = 28;

type Props = {
  mine: boolean;
  body: string;
  time: string;
  author?: string | null;
  /** Auteur, pour l'avatar (groupes et espaces seulement). */
  sender?: CommunityPeer | null;
  /** Première bulle d'une série du même auteur : affiche le nom. */
  first?: boolean;
  /** Dernière bulle d'une série : queue de la bulle et avatar. */
  last?: boolean;
  /** Réserve la place de l'avatar (groupes et espaces, messages reçus). */
  withAvatarSlot?: boolean;
  testID?: string;
};

function SenderAvatar({sender, name}: {sender: CommunityPeer | null | undefined; name: string}) {
  const {colors} = useTheme();
  const uri = sender?.avatarThumbUrl ?? sender?.avatarUrl ?? null;
  return (
    <View style={[styles.avatar, {backgroundColor: colors.goldPrestige}]}>
      {uri ? (
        <Image source={{uri}} style={StyleSheet.absoluteFill} resizeMode="cover" onError={refreshAfterImageError} />
      ) : (
        <Text variant="micro" style={{color: colors.bgDarkPremium}}>
          {initialsOf(name)}
        </Text>
      )}
    </View>
  );
}

export function CommunityBubble({
  mine,
  body,
  time,
  author,
  sender,
  first = true,
  last = true,
  withAvatarSlot = false,
  testID,
}: Props) {
  const {spacing} = useTheme();
  const {theme, textSize, radius} = useChatTheme();
  const text = mine ? theme.outText : theme.inText;
  const tail = Math.min(radius, 6);
  const name = author ?? sender?.displayName ?? '';
  const topGap = first ? spacing.sm : 2;
  return (
    <View
      style={[
        styles.line,
        mine ? styles.lineMine : styles.lineTheirs,
        {marginTop: topGap, gap: spacing.xs},
      ]}>
      {!mine && withAvatarSlot ? (
        <View style={styles.slot}>{last ? <SenderAvatar sender={sender} name={name} /> : null}</View>
      ) : null}
      <View
        testID={testID}
        style={[
          styles.bubble,
          {
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            borderRadius: radius,
            borderBottomRightRadius: mine && last ? tail : radius,
            borderBottomLeftRadius: !mine && last ? tail : radius,
            backgroundColor: mine ? theme.out : theme.inBg,
          },
        ]}>
        {!mine && first && author ? (
          <Text variant="captionStrong" style={{color: theme.accent}}>
            {author}
          </Text>
        ) : null}
        <Text style={{color: text, fontSize: textSize, lineHeight: Math.round(textSize * 1.4)}}>{body}</Text>
        <Text variant="micro" style={[styles.time, {color: text}]}>
          {time}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: {flexDirection: 'row', alignItems: 'flex-end', maxWidth: '88%'},
  lineMine: {alignSelf: 'flex-end'},
  lineTheirs: {alignSelf: 'flex-start'},
  slot: {width: SENDER_AVATAR, height: SENDER_AVATAR},
  avatar: {
    width: SENDER_AVATAR,
    height: SENDER_AVATAR,
    borderRadius: SENDER_AVATAR / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {flexShrink: 1, gap: 2, elevation: 1},
  time: {alignSelf: 'flex-end', opacity: 0.7},
});
