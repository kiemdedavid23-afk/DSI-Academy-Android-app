/**
 * Vendeur, écran d'entrée (Marketplace seulement) : présentation, « Comment ça marche »
 * en 3 étapes, « Ce qu'il vous faut », conditions d'utilisation, bouton de candidature.
 * L'assistant de candidature appartient à l'espace vendeur (document suivant) : tant
 * qu'il n'est pas branché (`onStart` absent), le bouton annonce son ouverture.
 */

import React, {useState} from 'react';
import {Pressable, ScrollView, View, StyleSheet} from 'react-native';
import {Button, Icon, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';

const STEPS = ['how1', 'how2', 'how3'] as const;
const NEEDS = ['need1', 'need2', 'need3', 'need4'] as const;
/** Textes du site, déjà dans l'app (mp.apply.landing). */
const L = 'mp.apply.landing';

export type SellerIntroScreenProps = {
  /** Coque : carte d'ambiance et sélecteurs, posés en tête. */
  shellHeader: React.ReactNode;
  /** Ouvre la candidature ; absent tant que l'espace vendeur n'existe pas. */
  onStart?: () => void;
};

export function SellerIntroScreen({shellHeader, onStart}: SellerIntroScreenProps) {
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const [accepted, setAccepted] = useState(false);
  const [soon, setSoon] = useState(false);

  const start = () => {
    if (onStart) {
      onStart();
    } else {
      setSoon(true);
    }
  };

  return (
    <ScrollView
      style={[styles.scrollView1, {backgroundColor: colors.bgApp}]}
      contentContainerStyle={{gap: spacing.xl, paddingBottom: spacing.xxxl}}
      testID="screen-marketplace-seller">
      {shellHeader}
      <View style={{gap: spacing.sm, paddingHorizontal: spacing.xl}}>
        <Text variant="title" accessibilityRole="header">
          {t(`${L}.title`)}
        </Text>
        <Text variant="body" color="secondary">
          {t(`${L}.body`)}
        </Text>
      </View>

      <View style={{gap: spacing.md, paddingHorizontal: spacing.xl}}>
        <Text variant="subtitle" accessibilityRole="header">
          {t(`${L}.howTitle`)}
        </Text>
        {STEPS.map((key, i) => (
          <View key={key} style={[styles.view1, {gap: spacing.md}]}>
            <View
              style={[
                styles.view2,
                {backgroundColor: colors.goldLight, borderColor: colors.goldBorder, borderRadius: radii.pill},
              ]}>
              <Text variant="bodySmallStrong" color="gold">
                {i + 1}
              </Text>
            </View>
            <Text variant="body" style={styles.text1} testID={`seller-step-${i + 1}`}>
              {t(`${L}.${key}`)}
            </Text>
          </View>
        ))}
      </View>

      <View style={{gap: spacing.sm, paddingHorizontal: spacing.xl}}>
        <Text variant="subtitle" accessibilityRole="header">
          {t(`${L}.needTitle`)}
        </Text>
        {NEEDS.map(key => (
          <View key={key} style={[styles.view1, {gap: spacing.sm}]}>
            <Icon name="CheckIcon" size={20} color={colors.goldPrestige} />
            <Text variant="body" style={styles.text1}>
              {t(`${L}.${key}`)}
            </Text>
          </View>
        ))}
      </View>

      <View style={{gap: spacing.md, paddingHorizontal: spacing.xl}}>
        <Pressable
          onPress={() => setAccepted(v => !v)}
          accessibilityRole="checkbox"
          accessibilityState={{checked: accepted}}
          testID="seller-terms"
          style={[
            styles.pressable1,
            {backgroundColor: colors.goldLight, borderColor: colors.goldBorder, borderRadius: radii.md, gap: spacing.md, padding: spacing.md},
          ]}>
          <View
            style={[
              styles.view4,
              accepted ? {backgroundColor: colors.goldPrestige} : styles.view3,
              {borderColor: accepted ? colors.goldPrestige : colors.borderLight},
            ]}>
            {accepted ? <Icon name="CheckIcon" size={16} color={colors.bgApp} /> : null}
          </View>
          <Text variant="bodySmall" style={styles.text1}>
            {t(`${L}.termsPrefix`)}
            <Text variant="bodySmallStrong" style={styles.text2}>
              {t(`${L}.termsLink`)}
            </Text>
            {t(`${L}.termsSuffix`)}
          </Text>
        </Pressable>
        <Button
          label={`${t(`${L}.start`)}  →`}
          onPress={start}
          disabled={!accepted}
          testID="seller-start"
        />
        {!accepted ? (
          <Text variant="caption" color="secondary" style={styles.text3} testID="seller-check-note">
            {t(`${L}.hintCheck`)}
          </Text>
        ) : null}
        {soon ? (
          <Text variant="caption" color="secondary" testID="seller-start-soon">
            {t('commerce.shell.seller.startSoon')}
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView1: {flex: 1},
  view1: {alignItems: 'center', flexDirection: 'row'},
  view2: {alignItems: 'center', borderWidth: 1, height: 32, justifyContent: 'center', width: 32},
  text1: {flex: 1},
  pressable1: {alignItems: 'center', borderWidth: 1, flexDirection: 'row', minHeight: 44},
  view3: {backgroundColor: 'transparent'},
  view4: {
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 1,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  text2: {textDecorationLine: 'underline'},
  text3: {textAlign: 'center'},
});
