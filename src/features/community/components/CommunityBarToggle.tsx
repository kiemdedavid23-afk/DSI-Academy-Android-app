/**
 * Interrupteur de la barre du bas : petite languette discrète collée au bord gauche, à mi-hauteur.
 * Un appui masque la barre du bas dans toute la Communauté, un second appui la rend.
 * Absent dans une discussion (la barre n'y existe jamais).
 */

import React from 'react';
import {Pressable, View, StyleSheet} from 'react-native';
import {Icon, useTheme, withAlpha} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {communityBarStore, useCommunityBarHidden} from '../store/communityBarStore';

const WIDTH = 18;
const HEIGHT = 56;

export function CommunityBarToggle() {
  const {t} = useTranslation();
  const {colors} = useTheme();
  const hidden = useCommunityBarHidden();
  return (
    <Pressable
      onPress={() => { communityBarStore.toggle(); }}
      accessibilityRole="switch"
      accessibilityState={{checked: !hidden}}
      accessibilityLabel={hidden ? t('communityApp.barToggle.show') : t('communityApp.barToggle.hide')}
      testID="community-bar-toggle"
      hitSlop={{top: 12, bottom: 12, right: 14}}
      style={[
        styles.tab,
        {
          borderColor: colors.goldBorder,
          backgroundColor: withAlpha(colors.bgDarkPremium, 0.6),
        },
      ]}>
      {/* Barre visible : la flèche pointe vers le bas (on la masque) ; masquée : vers le haut. */}
      <View style={hidden ? styles.up : undefined}>
        <Icon name="ChevronDownIcon" size={14} color={colors.goldPrestige} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: {
    position: 'absolute',
    left: 0,
    top: '55%',
    width: WIDTH,
    height: HEIGHT,
    borderTopRightRadius: WIDTH / 2,
    borderBottomRightRadius: WIDTH / 2,
    borderWidth: 1,
    borderLeftWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  up: {transform: [{rotate: '180deg'}]},
});
