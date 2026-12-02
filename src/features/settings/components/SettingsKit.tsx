/**
 * Kit visuel des Paramètres : fond uni (jamais la photo), barre du haut avec
 * bouton retour rond + titre centré, groupes de lignes arrondis.
 * Utilisé par le hub et par toutes les sous-pages.
 */

import React, {useEffect, useRef} from 'react';
import {Animated, Easing, View, ScrollView, Pressable, Switch, StyleSheet} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Text, Icon, useTheme} from '@shared/designsystem';
import {preferencesStore} from '@shared/preferences';

type IconName = React.ComponentProps<typeof Icon>['name'];

function RoundButton({
  icon,
  onPress,
  label,
  testID,
}: {
  icon?: IconName;
  onPress?: () => void;
  label: string;
  testID?: string;
}) {
  const {colors, elevation} = useTheme();
  if (!icon || !onPress) {
    return <View style={styles.round} />;
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={[
        styles.round,
        styles.pressable1,
        {backgroundColor: colors.bgSurface, borderColor: colors.borderLight, borderWidth: StyleSheet.hairlineWidth, elevation: elevation.small, shadowColor: elevation.shadowColor, shadowOffset: {width: 0, height: 1}},
      ]}>
      <Icon name={icon} size={22} color={colors.textPrimary} />
    </Pressable>
  );
}

export function SettingsScaffold({
  title,
  onBack,
  onInfo,
  backLabel,
  infoLabel,
  children,
  testID,
}: {
  title: string;
  onBack: () => void;
  onInfo?: () => void;
  backLabel: string;
  infoLabel?: string;
  children: React.ReactNode;
  testID?: string;
}) {
  const {colors} = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[styles.view1, {backgroundColor: colors.bgApp, paddingTop: insets.top}]}
      testID={testID}>
      <View style={styles.topBar}>
        <RoundButton icon="ChevronLeftIcon" onPress={onBack} label={backLabel} testID="settings-back" />
        <Text
          numberOfLines={1}
          style={[styles.topTitle, {color: colors.textPrimary}]}
          accessibilityRole="header">
          {title}
        </Text>
        <RoundButton icon="HelpIcon" onPress={onInfo} label={infoLabel ?? ''} />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </View>
  );
}

export function SettingsLabel({children}: {children: string}) {
  const {colors} = useTheme();
  return (
    <Text style={[styles.label, {color: colors.textSecondary}]}>{children}</Text>
  );
}

export function SettingsGroup({children}: {children: React.ReactNode}) {
  const {colors, radii} = useTheme();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View
      style={[
        styles.group,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.borderLight,
          borderRadius: radii.lg + 6,
        },
      ]}>
      {items.map((child, i) => (
        <View key={i}>
          {child}
          {i < items.length - 1 ? (
            <View style={[styles.divider, {backgroundColor: colors.borderLight}]} />
          ) : null}
        </View>
      ))}
    </View>
  );
}

export function SettingsRow({
  icon,
  title,
  desc,
  onPress,
  right,
  chevron,
  danger,
  disabled,
  testID,
}: {
  icon?: IconName;
  title: string;
  desc?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  chevron?: boolean;
  danger?: boolean;
  disabled?: boolean;
  testID?: string;
}) {
  const {colors} = useTheme();
  const tint = danger ? colors.dangerText : colors.textPrimary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      testID={testID}
      style={[styles.row, disabled ? styles.pressable2 : styles.pressable3]}>
      {icon ? <SettingsIconTile icon={icon} danger={danger} /> : null}
      <View style={styles.rowTexts}>
        <Text style={[styles.rowTitle, {color: tint}]}>{title}</Text>
        {desc ? (
          <Text style={[styles.rowDesc, {color: colors.textSecondary}]}>{desc}</Text>
        ) : null}
      </View>
      {right}
      {chevron ? <Icon name="ChevronRightIcon" size={20} color={colors.textMuted} /> : null}
    </Pressable>
  );
}


/** Tuile d'icône arrondie (bleu doux ; or si `gold`, rouge si `danger`). */
export function SettingsIconTile({
  icon,
  gold,
  danger,
  size = 42,
}: {
  icon: IconName;
  gold?: boolean;
  danger?: boolean;
  size?: number;
}) {
  const {colors} = useTheme();
  const bg = danger ? colors.dangerBg : gold ? colors.goldLight : colors.blueLight;
  const fg = danger ? colors.dangerText : gold ? colors.goldPrestige : colors.blueActive;
  return (
    <View
      style={[
        styles.tile,
        {width: size, height: size, borderRadius: size * 0.34, backgroundColor: bg, borderColor: gold ? colors.goldBorder : 'transparent'},
      ]}>
      <Icon name={icon} size={Math.round(size * 0.52)} color={fg} />
    </View>
  );
}

/**
 * Apparition douce (fondu + léger glissement), décalée selon `index` : donne de la vie aux
 * pages. Aucun mouvement si l'utilisateur a choisi « Réduire les animations ».
 */
export function Reveal({index = 0, children}: {index?: number; children: React.ReactNode}) {
  const progress = useRef(new Animated.Value(preferencesStore.get().reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (preferencesStore.get().reduceMotion) {
      return;
    }
    Animated.timing(progress, {
      toValue: 1,
      duration: 380,
      delay: Math.min(index, 8) * 55,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [index, progress]);
  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [{translateY: progress.interpolate({inputRange: [0, 1], outputRange: [14, 0]})}],
      }}>
      {children}
    </Animated.View>
  );
}

/** Bandeau d'identité d'une sous-page : grande tuile dorée, titre et phrase d'explication. */
export function SettingsHero({
  icon,
  title,
  text,
}: {
  icon: IconName;
  title: string;
  text?: string;
}) {
  const {colors, radii} = useTheme();
  return (
    <Reveal>
      <View
        style={[
          styles.hero,
          {backgroundColor: colors.bgSurface, borderColor: colors.goldBorder, borderRadius: radii.lg + 6},
        ]}>
        <View style={[styles.heroHalo, {backgroundColor: colors.goldLight}]}>
          <SettingsIconTile icon={icon} gold size={56} />
        </View>
        <Text style={[styles.heroTitle, {color: colors.textPrimary}]}>{title}</Text>
        {text ? (
          <Text style={[styles.heroText, {color: colors.textSecondary}]}>{text}</Text>
        ) : null}
      </View>
    </Reveal>
  );
}

/** Ligne à interrupteur (piste dorée). */
export function SettingsSwitchRow({
  icon,
  title,
  desc,
  value,
  onValueChange,
  disabled,
  testID,
}: {
  icon?: IconName;
  title: string;
  desc?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  testID?: string;
}) {
  const {colors} = useTheme();
  return (
    <View style={[styles.row, disabled ? styles.pressable2 : null]}>
      {icon ? <SettingsIconTile icon={icon} /> : null}
      <View style={styles.rowTexts}>
        <Text style={[styles.rowTitle, {color: colors.textPrimary}]}>{title}</Text>
        {desc ? <Text style={[styles.rowDesc, {color: colors.textSecondary}]}>{desc}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        accessibilityLabel={title}
        trackColor={{false: colors.borderLight, true: colors.goldPrestige}}
        thumbColor={colors.switchKnob}
        testID={testID}
      />
    </View>
  );
}

/** Note d'information (fond doux, filet doré à gauche). */
export function SettingsNote({children}: {children: string}) {
  const {colors, radii} = useTheme();
  return (
    <View
      style={[
        styles.note,
        {backgroundColor: colors.bgSurfaceAlt, borderLeftColor: colors.goldPrestige, borderRadius: radii.md},
      ]}>
      <Text style={[styles.rowDesc, {color: colors.textSecondary}]}>{children}</Text>
    </View>
  );
}

/** Ligne d'information en lecture seule : petit libellé + valeur. */
export function SettingsInfoRow({label, value}: {label: string; value: string}) {
  const {colors} = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.rowTexts}>
        <Text style={[styles.rowDesc, {color: colors.textSecondary}]}>{label}</Text>
        <Text style={[styles.rowTitle, {color: colors.textPrimary}]}>{value}</Text>
      </View>
    </View>
  );
}

export function SettingsBadge({text}: {text: string}) {
  const {colors} = useTheme();
  return (
    <View
      style={[
        styles.badge,
        {backgroundColor: colors.bgSurfaceAlt, borderColor: colors.borderLight},
      ]}>
      <Text style={[styles.text1, {color: colors.textSecondary}]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {alignItems: 'center', justifyContent: 'center', borderWidth: 1},
  hero: {alignItems: 'center', borderWidth: 1, paddingVertical: 22, paddingHorizontal: 20, gap: 6},
  heroHalo: {width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center', marginBottom: 6},
  heroTitle: {fontFamily: 'Fraunces-Bold', fontSize: 22, lineHeight: 29, textAlign: 'center'},
  heroText: {fontSize: 14, lineHeight: 20, textAlign: 'center'},
  note: {borderLeftWidth: 3, paddingVertical: 12, paddingHorizontal: 14},
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700'},
  content: {padding: 16, paddingBottom: 40, gap: 18},
  label: {
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: -8,
    marginLeft: 6,
  },
  group: {borderWidth: 1, overflow: 'hidden', elevation: 1, shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: {width: 0, height: 2}},
  divider: {height: StyleSheet.hairlineWidth, marginLeft: 74},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 16,
    paddingHorizontal: 18,
    minHeight: 56,
  },
  rowTexts: {flex: 1, gap: 2},
  rowTitle: {fontSize: 17, lineHeight: 23},
  rowDesc: {fontSize: 13.5, lineHeight: 19},
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  pressable1: {shadowOpacity: 0.12, shadowRadius: 4},
  view1: {flex: 1},
  pressable2: {opacity: 0.55},
  pressable3: {opacity: 1},
  text1: {fontSize: 12.5, fontWeight: '600'},
});
