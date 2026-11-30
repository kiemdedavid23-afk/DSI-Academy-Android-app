/**
 * Bulle de message : couleurs, taille du texte et arrondi viennent des réglages
 * d'affichage des discussions (thème choisi dans « Paramètres des échanges »).
 */

import React from 'react';
import {View} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';
import {useChatTheme} from '../store/chatThemeStore';

type Props = {
  mine: boolean;
  body: string;
  time: string;
  author?: string | null;
  testID?: string;
};

export function CommunityBubble({mine, body, time, author, testID}: Props) {
  const {spacing} = useTheme();
  const {theme, textSize, radius} = useChatTheme();
  const text = mine ? theme.outText : theme.inText;
  const tail = Math.min(radius, 6);
  return (
    <View
      testID={testID}
      style={{
        alignSelf: mine ? 'flex-end' : 'flex-start',
        maxWidth: '82%',
        marginVertical: 2,
        gap: 2,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius,
        borderBottomRightRadius: mine ? tail : radius,
        borderBottomLeftRadius: mine ? radius : tail,
        backgroundColor: mine ? theme.out : theme.inBg,
        elevation: 1,
      }}>
      {!mine && author ? (
        <Text variant="captionStrong" style={{color: theme.accent}}>
          {author}
        </Text>
      ) : null}
      <Text style={{color: text, fontSize: textSize, lineHeight: Math.round(textSize * 1.4)}}>
        {body}
      </Text>
      <Text variant="micro" style={{alignSelf: 'flex-end', opacity: 0.7, color: text}}>
        {time}
      </Text>
    </View>
  );
}
