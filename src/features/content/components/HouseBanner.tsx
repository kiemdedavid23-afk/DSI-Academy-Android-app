/**
 * Bandeau d'une maison (site : ContentHouseLayout.jsx + HouseShell.css).
 * Mesuré sur les captures du site (720 px = 360 dp) :
 *  · pas de carte : les deux éventails de couvertures (CoverFans, demi-cercles) et le
 *    texte posent sur le fond de l'écran ;
 *  · le fond sombre est limité au sélecteur des quatre maisons (barre arrondie) ;
 *  · puis icône + « GRANDE MAISON DSI » + titre + accroche ;
 *  · sous la carte : pastilles de sections, collées au bord gauche.
 */
import React, {useCallback, useRef} from 'react';
import {Pressable, ScrollView, View, StyleSheet} from 'react-native';
import {Icon, Text, useTheme, withAlpha} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {HOUSE_ORDER, HOUSE_VISUALS, type HouseId} from '@shared/houses/houseVisuals';
import {CoverFans} from './CoverFans';

const ICON_BOX = 47.5;
const PAD = 13.5;

export type HouseSection = 'discover' | 'explore';

export type HouseBannerProps = {
  houseId: HouseId;
  section: HouseSection;
  onSwitchHouse?: (house: HouseId) => void;
  onSection: (section: HouseSection) => void;
};

export function HouseBanner({houseId, section, onSwitchHouse, onSection}: HouseBannerProps) {
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const visual = HOUSE_VISUALS[houseId];
  const sections: HouseSection[] = ['discover', 'explore'];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scroller = useRef<any>(null);
  const xs = useRef<Partial<Record<HouseId, number>>>({});

  // Le site fait défiler le sélecteur pour montrer la maison précédente à gauche.
  const reveal = useCallback(() => {
    const idx = HOUSE_ORDER.indexOf(houseId);
    const target = HOUSE_ORDER[Math.max(0, Math.min(idx, 2) - 1)];
    const x = xs.current[target];
    if (typeof x === 'number') {
      scroller.current?.scrollTo({x: Math.max(0, x - 5), animated: false});
    }
  }, [houseId]);

  return (
    <View style={styles.view1}>
      <View style={{paddingHorizontal: PAD}}>
        <CoverFans houseId={houseId} />
        <ScrollView
          ref={scroller}
          horizontal
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={reveal}
          style={[
            styles.scrollView1,
            {backgroundColor: colors.houseBannerBg, borderColor: colors.goldBorder, borderRadius: radii.pill},
          ]}
          contentContainerStyle={{gap: spacing.xs, padding: spacing.xs}}
          accessibilityLabel={t('content.nav.switcherLabel')}>
          {HOUSE_ORDER.map(id => {
            const v = HOUSE_VISUALS[id];
            const active = id === houseId;
            return (
              <Pressable
                key={id}
                onLayout={e => {
                  xs.current[id] = e.nativeEvent.layout.x;
                }}
                onPress={() => (active ? undefined : onSwitchHouse?.(id))}
                accessibilityRole="button"
                accessibilityState={{selected: active}}
                testID={`house-switch-${id}`}
                style={[
                  styles.pressable5,
                  active ? {backgroundColor: withAlpha(colors.goldPrestige, 0.25)} : styles.pressable1,
                  active ? {borderColor: withAlpha(colors.goldPrestige, 0.5)} : styles.pressable2,
                  active ? styles.pressable3 : styles.pressable4,
                  {borderRadius: radii.pill, gap: spacing.sm},
                ]}>
                <Icon name={v.icon} size={18} color={colors.textOnDark} />
                <Text variant="bodySmallStrong" color="onDark" style={styles.text1}>
                  {t(v.nameKey)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={styles.view2}>
          <View
            style={[
              styles.view3,
              {backgroundColor: colors.bgSurface, borderColor: colors.goldBorder, borderRadius: radii.md, height: ICON_BOX, width: ICON_BOX},
            ]}>
            <Icon name={visual.icon} size={26} color={colors.textPrimary} />
          </View>
          <View style={styles.view4}>
            <Text
              variant="overline"
              color="gold"
              style={styles.text2}>
              {t('houses.eyebrow')}
            </Text>
            <Text variant="title" color="primary" accessibilityRole="header">
              {t(visual.nameKey)}
            </Text>
            <Text variant="bodySmall" color="secondary">
              {t(visual.taglineKey)}
            </Text>
          </View>
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={t('content.nav.sectionsLabel')}
        contentContainerStyle={{gap: spacing.sm}}>
        {sections.map(id => {
          const active = id === section;
          return (
            <Pressable
              key={id}
              onPress={() => onSection(id)}
              accessibilityRole="button"
              accessibilityState={{selected: active}}
              testID={`house-section-${id}`}
              style={[
                styles.pressable6,
                active ? {borderColor: colors.goldBorder} : styles.pressable2,
                {backgroundColor: active ? colors.pillActiveBg : colors.bgSurface, borderRadius: radii.pill},
              ]}>
              <Text variant="bodySmall" color={active ? 'primary' : 'secondary'}>
                {t(`content.nav.${id}`)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {gap: 16.5},
  scrollView1: {alignSelf: 'stretch', borderWidth: 1, flexGrow: 0, marginTop: 16},
  pressable1: {backgroundColor: 'transparent'},
  pressable2: {borderColor: 'transparent'},
  pressable3: {opacity: 1},
  pressable4: {opacity: 0.8},
  pressable5: {
    alignItems: 'center',
    borderWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  text1: {fontSize: 13},
  view2: {alignItems: 'flex-end', flexDirection: 'row', gap: 14, marginTop: 30.5},
  view3: {alignItems: 'center', borderWidth: 1, justifyContent: 'center'},
  view4: {flex: 1},
  text2: {fontSize: 11, letterSpacing: 0.95, textTransform: 'uppercase'},
  pressable6: {
    alignItems: 'center',
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
});
