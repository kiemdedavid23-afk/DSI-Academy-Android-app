/**
 * Carte d'ambiance en tête de chaque section (Marketplace et Boutique) :
 * image sombre, étiquette dorée, titre, phrase, pastille loupe décorative.
 */

import React from 'react';
import {ImageBackground, View, StyleSheet} from 'react-native';
import {Icon, Scrim, Text, useTheme, withAlpha} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {artForIndex} from '../logic/art';
import {HERO_ART_INDEX, type CommerceSection} from '../logic/commerceSections';
import type {CommerceSource} from '../store/commerceTypes';

const HEIGHT = 200;
const BADGE = 40;

export type CommerceHeroProps = {
  source: CommerceSource;
  section: CommerceSection;
};

export function CommerceHero({source, section}: CommerceHeroProps) {
  const {t} = useTranslation();
  const {colors, radii, spacing} = useTheme();
  const base = `commerce.shell.hero.${source}.${section}`;

  return (
    <ImageBackground
      source={artForIndex(HERO_ART_INDEX[section])}
      resizeMode="cover"
      style={[
        styles.imageBackground1,
        {backgroundColor: colors.bgDarkPremium, borderColor: colors.goldBorder, borderRadius: radii.lg, height: HEIGHT, marginHorizontal: spacing.xl},
      ]}
      testID="commerce-hero">
      <Scrim from={0.1} to={0.85} />
      <View style={[styles.view1, {padding: spacing.lg}]}>
        <Text
          variant="overline"
          color="gold"
          style={styles.text1}>
          {t(`commerce.shell.eyebrow.${source}`)}
        </Text>
        <View style={{gap: spacing.xs}}>
          <Text variant="title" color="onDark" accessibilityRole="header">
            {t(`${base}.title`)}
          </Text>
          <Text variant="bodySmall" color="onDark" style={styles.text2}>
            {t(`${base}.body`)}
          </Text>
        </View>
      </View>
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.view2,
          {backgroundColor: withAlpha(colors.bgDarkPremium, 0.55), borderColor: withAlpha(colors.textOnDark, 0.3), borderRadius: BADGE / 2, height: BADGE, right: spacing.lg, top: spacing.lg, width: BADGE},
        ]}>
        <Icon name="SearchIcon" size={20} color={colors.textOnDark} />
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  imageBackground1: {borderWidth: 1, overflow: 'hidden'},
  view1: {flex: 1, justifyContent: 'space-between'},
  text1: {fontSize: 11, letterSpacing: 0.95, textTransform: 'uppercase'},
  text2: {opacity: 0.9},
  view2: {alignItems: 'center', borderWidth: 1, justifyContent: 'center', position: 'absolute'},
});
