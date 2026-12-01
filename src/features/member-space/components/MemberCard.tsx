/**
 * Carte de membre DSI Academy, au format carte d'identité (85,6 × 54 mm).
 * Même rendu à l'écran, à l'impression et à l'export (PDF, PNG) : les couleurs
 * sont fixes (papier clair, bleu marine, or) et ne suivent pas le thème sombre.
 * Toutes les mesures se calculent à partir de `width` (référence : 340 px).
 * Props locales uniquement (R-LAY-6).
 */

import React, {forwardRef, type ComponentRef} from 'react';
import {Image, StyleSheet, View} from 'react-native';
import {Text, memberCardPalette as pal} from '@shared/designsystem';

const LOGO = require('@assets/images/dsi-logo.webp');

export const CARD_RATIO = 85.6 / 54;

const NAVY = pal.navy;
const GOLD = pal.gold;
const PAPER = pal.paper;
const INK = pal.ink;
const MUTED = pal.muted;

export type CardViewRef = ComponentRef<typeof View>;

export type MemberCardProfile = {
  identifiantDsi: string;
  nom: string;
  prenom: string;
  codeParrainage?: string | null;
  levelLabel?: string | null;
  pays?: string | null;
  photoUrl?: string | null;
  language?: 'fr' | 'en';
};

export type MemberCardProps = {
  profile: MemberCardProfile;
  subscriptionActive: boolean;
  /** Largeur de la carte en pixels (la hauteur suit le format 85,6 × 54). */
  width?: number;
};

function Field({
  label,
  value,
  s,
  strong,
}: {
  label: string;
  value: string;
  s: number;
  strong?: boolean;
}) {
  return (
    <View style={{marginBottom: 5 * s}}>
      <Text
        allowFontScaling={false}
        style={{fontSize: 7.5 * s, color: MUTED, letterSpacing: 0.6 * s, fontWeight: '700'}}
        numberOfLines={1}>
        {label}
      </Text>
      <Text
        allowFontScaling={false}
        style={{fontSize: (strong ? 12.5 : 11.5) * s, color: INK, fontWeight: strong ? '800' : '700'}}
        numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

export const MemberCard = forwardRef<CardViewRef, MemberCardProps>(function MemberCardView(
  {profile, subscriptionActive, width = 340},
  ref,
) {
  const s = width / 340;
  const height = width / CARD_RATIO;
  const fr = (profile.language ?? 'fr') === 'fr';
  const initials = `${(profile.prenom || 'M')[0]}${(profile.nom || '')[0] || ''}`.toUpperCase();
  const dash = '—';

  return (
    <View
      ref={ref}
      collapsable={false}
      style={{
        width,
        height,
        borderRadius: 14 * s,
        overflow: 'hidden',
        backgroundColor: PAPER,
        borderWidth: 1,
        borderColor: pal.paperBorder,
      }}
      testID="member-card">
      {/* Filigrane */}
      <Image
        source={LOGO}
        style={{
          position: 'absolute',
          right: -20 * s,
          bottom: -24 * s,
          width: 170 * s,
          height: 123 * s,
          opacity: 0.07,
        }}
        resizeMode="contain"
      />

      {/* Bandeau blanc : logo + nom */}
      <View
        style={{
          height: 46 * s,
          backgroundColor: pal.white,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 12 * s,
          gap: 8 * s,
        }}>
        <Image
          source={LOGO}
          style={{width: 48 * s, height: 35 * s}}
          resizeMode="contain"
        />
        <View style={{flex: 1}}>
          <Text
            allowFontScaling={false}
            style={{color: NAVY, fontSize: 13 * s, fontWeight: '800', letterSpacing: 1.4 * s}}>
            DSI ACADEMY
          </Text>
        </View>
        <Text
          allowFontScaling={false}
          style={{color: GOLD, fontSize: 8 * s, fontWeight: '800', letterSpacing: 1 * s}}>
          {fr ? 'CARTE DE MEMBRE' : 'MEMBER CARD'}
        </Text>
      </View>
      <View style={{height: 2.5 * s, backgroundColor: GOLD}} />

      {/* Corps */}
      <View style={{flex: 1, flexDirection: 'row', padding: 12 * s, gap: 12 * s}}>
        <View
          style={{
            width: 78 * s,
            height: 98 * s,
            borderRadius: 6 * s,
            overflow: 'hidden',
            backgroundColor: NAVY,
            borderWidth: 1.5 * s,
            borderColor: GOLD,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {profile.photoUrl ? (
            <Image
              source={{uri: profile.photoUrl}}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
          ) : (
            <Text
              allowFontScaling={false}
              style={{color: pal.white, fontSize: 30 * s, fontWeight: '800'}}>
              {initials}
            </Text>
          )}
        </View>

        <View style={{flex: 1}}>
          <Field s={s} label={fr ? 'NOM' : 'LAST NAME'} value={profile.nom || dash} strong />
          <Field s={s} label={fr ? 'PRÉNOM(S)' : 'FIRST NAME(S)'} value={profile.prenom || dash} strong />
          <Field s={s} label={fr ? 'N° MEMBRE' : 'MEMBER NO.'} value={profile.identifiantDsi || dash} />
          <View style={{flexDirection: 'row', gap: 12 * s}}>
            <View style={{flex: 1}}>
              <Field s={s} label={fr ? 'PAYS' : 'COUNTRY'} value={profile.pays || dash} />
            </View>
            <View style={{flex: 1}}>
              <Field s={s} label={fr ? 'NIVEAU' : 'LEVEL'} value={profile.levelLabel || dash} />
            </View>
          </View>
        </View>
      </View>

      {/* Pied */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 12 * s,
          paddingBottom: 8 * s,
        }}>
        <Text allowFontScaling={false} style={{fontSize: 8 * s, color: MUTED, fontWeight: '600'}}>
          {profile.codeParrainage
            ? `${fr ? 'Code parrainage' : 'Referral code'} : ${profile.codeParrainage}`
            : ' '}
        </Text>
        <View
          style={{
            paddingVertical: 2.5 * s,
            paddingHorizontal: 8 * s,
            borderRadius: 999,
            backgroundColor: subscriptionActive ? pal.activeBg : pal.inactiveBg,
          }}>
          <Text
            allowFontScaling={false}
            style={{
              fontSize: 8 * s,
              fontWeight: '800',
              letterSpacing: 0.8 * s,
              color: subscriptionActive ? pal.activeText : pal.inactiveText,
            }}>
            {subscriptionActive ? (fr ? 'ACTIF' : 'ACTIVE') : fr ? 'INACTIF' : 'INACTIVE'}
          </Text>
        </View>
      </View>
      <View style={{height: 4 * s, backgroundColor: NAVY}} />
    </View>
  );
});
