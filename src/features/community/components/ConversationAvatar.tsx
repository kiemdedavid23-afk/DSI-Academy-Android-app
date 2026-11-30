/**
 * Avatar d'une conversation, commun à la liste et à l'en-tête de discussion :
 * photo du membre (privée), visuel de l'espace, ou initiales dorées (groupe, Support).
 */

import React from 'react';
import {Image, StyleSheet} from 'react-native';
import type {ConversationSummary} from '../store/communityTypes';
import {MemberAvatar, useTheme} from '@shared/designsystem';
import {initialsOf} from '@shared/community';
import {refreshAfterImageError} from '@shared/store';
import {spaceImageFor} from '../spaceImages';

const SPACE_AVATAR = 44;

type Props = {
  conversation: Pick<ConversationSummary, 'id' | 'type' | 'title' | 'spaceId' | 'peer'>;
};

export function ConversationAvatar({conversation: c}: Props) {
  const {colors} = useTheme();
  if (c.type === 'space') {
    return (
      <Image
        source={spaceImageFor(c.spaceId ?? c.id)}
        accessibilityIgnoresInvertColors
        style={[styles.space, {borderColor: colors.memberCardAvatarBorder, backgroundColor: colors.bgDarkPremium}]}
      />
    );
  }
  return (
    <MemberAvatar
      initials={initialsOf(c.title)}
      size="sm"
      src={c.type === 'direct' ? c.peer?.avatarThumbUrl ?? c.peer?.avatarUrl ?? null : null}
      onImageError={refreshAfterImageError}
    />
  );
}

const styles = StyleSheet.create({
  space: {width: SPACE_AVATAR, height: SPACE_AVATAR, borderRadius: SPACE_AVATAR / 2, borderWidth: 2},
});
