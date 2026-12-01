/**
 * Haut de la page Profil : un rond (la photo), le nom en dessous, un bouton
 * appareil photo collé au rond. Comme sur Telegram, la photo grandit quand on tire
 * vers le bas en haut de page (elle reste grande après le relâchement), et revient
 * à sa taille normale dès qu'on refait défiler la page vers le haut. Un toucher sur
 * le rond la fait aussi grandir ou rétrécir.
 *
 * `expand` (0 → rond de 128, 1 → photo pleine largeur) est piloté par le parent
 * (MemberProfileScreen) qui lit les gestes du ScrollView.
 */

import React from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';
import {CameraGlyph} from './ProfileIcons';

export const HERO_COLLAPSED = 128;
export const HERO_PAGE_PADDING = 16;

type Props = {
  expand: Animated.Value;
  name: string;
  initials: string;
  avatarUrl: string | null;
  statusLabel: string;
  active: boolean;
  busy: boolean;
  errorText: string;
  onToggle: () => void;
  onChangePhoto: () => void;
  onImageError: () => void;
};

export function ProfileHero({
  expand,
  name,
  initials,
  avatarUrl,
  statusLabel,
  active,
  busy,
  errorText,
  onToggle,
  onChangePhoto,
  onImageError,
}: Props) {
  const {colors, radii, glass} = useTheme();
  const {width: screenW} = useWindowDimensions();
  const expandedH = Math.min(Math.round(screenW * 1.05), 440);

  const width = expand.interpolate({inputRange: [0, 1], outputRange: [HERO_COLLAPSED, screenW]});
  const height = expand.interpolate({inputRange: [0, 1], outputRange: [HERO_COLLAPSED, expandedH]});
  const radius = expand.interpolate({inputRange: [0, 1], outputRange: [HERO_COLLAPSED / 2, 0]});
  const bleed = expand.interpolate({inputRange: [0, 1], outputRange: [0, -HERO_PAGE_PADDING]});
  const camPos = expand.interpolate({inputRange: [0, 1], outputRange: [2, 16]});
  const initialsSize = expand.interpolate({inputRange: [0, 1], outputRange: [44, 120]});

  return (
    <View style={styles.wrap} testID="profile-hero">
      <Animated.View
        style={[styles.bleed, {marginHorizontal: bleed, marginTop: bleed}]}>
        <Animated.View style={{width, height}}>
          <Pressable
            onPress={onToggle}
            accessibilityRole="imagebutton"
            accessibilityLabel={name}
            style={StyleSheet.absoluteFill}>
            <Animated.View
              style={[
                styles.photo,
                {
                  borderRadius: radius,
                  backgroundColor: colors.bluePrimary,
                  borderColor: colors.goldBorder,
                },
              ]}>
              {avatarUrl ? (
                <Image
                  source={{uri: avatarUrl}}
                  style={StyleSheet.absoluteFill}
                  resizeMode="cover"
                  onError={onImageError}
                />
              ) : (
                <Animated.Text
                  allowFontScaling={false}
                  style={[styles.initials, {fontSize: initialsSize, color: colors.textOnPrimary}]}>
                  {initials}
                </Animated.Text>
              )}
            </Animated.View>
          </Pressable>
          <Animated.View style={[styles.cam, {right: camPos, bottom: camPos}]}>
            <Pressable
              onPress={onChangePhoto}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Changer la photo"
              style={[
                styles.camBtn,
                {backgroundColor: colors.bluePrimary, borderColor: colors.bgSurface},
              ]}
              testID="profile-camera-button">
              {busy ? (
                <ActivityIndicator size="small" color={colors.textOnPrimary} />
              ) : (
                <CameraGlyph size={20} color={colors.textOnPrimary} />
              )}
            </Pressable>
          </Animated.View>
        </Animated.View>
      </Animated.View>

      <View
        style={[
          styles.nameBox,
          {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.lg},
        ]}>
        <Text style={[styles.name, {color: colors.textPrimary}]} numberOfLines={2}>
          {name}
        </Text>
        <Text
          style={[styles.status, {color: active ? colors.success : colors.textMuted}]}>
          {statusLabel}
        </Text>
        {errorText ? (
          <Text accessibilityRole="alert" style={[styles.error, {color: colors.error}]}>
            {errorText}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {alignItems: 'center', gap: 12},
  bleed: {alignItems: 'center', alignSelf: 'stretch'},
  photo: {
    flex: 1,
    alignSelf: 'stretch',
    overflow: 'hidden',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {fontWeight: '800'},
  cam: {position: 'absolute'},
  camBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameBox: {
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 2,
    maxWidth: '92%',
  },
  name: {fontFamily: 'Fraunces-SemiBold', fontSize: 24, lineHeight: 30, textAlign: 'center'},
  status: {fontSize: 13.5, fontWeight: '600'},
  error: {fontSize: 12.5, textAlign: 'center'},
});
