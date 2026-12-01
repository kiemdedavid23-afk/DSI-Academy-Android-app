/**
 * Carte de membre DSI Academy, au format carte d'identité (85,6 × 54 mm).
 * Même carte pour tous les membres, abonnés ou non. Même rendu à l'écran, à
 * l'impression et à l'export (PDF, PNG) : couleurs fixes, indépendantes du thème.
 * Toutes les mesures se calculent à partir de `width` (référence : 340 px).
 * Le QR code ouvre le lien de parrainage du membre.
 * Props locales uniquement (R-LAY-6).
 */

import React, {forwardRef, type ComponentRef} from 'react';
import {Image, StyleSheet, View} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import {Text, memberCardPalette as pal} from '@shared/designsystem';

const LOGO = require('@assets/images/dsi-logo.webp');

export const CARD_RATIO = 85.6 / 54;

export type CardViewRef = ComponentRef<typeof View>;

export type MemberCardProfile = {
  identifiantDsi: string;
  nom: string;
  prenom: string;
  codeParrainage?: string | null;
  levelLabel?: string | null;
  pays?: string | null;
  email?: string | null;
  whatsapp?: string | null;
  /** Lien de parrainage encodé dans le QR code (vide : pas de QR). */
  inviteLink?: string | null;
  photoUrl?: string | null;
  language?: 'fr' | 'en';
};

export type MemberCardProps = {
  profile: MemberCardProfile;
  /** Largeur de la carte en pixels (la hauteur suit le format 85,6 × 54). */
  width?: number;
};

function Field({
  label,
  value,
  s,
  size = 11,
  weight = '700',
}: {
  label: string;
  value: string;
  s: number;
  size?: number;
  weight?: '700' | '800';
}) {
  return (
    <View style={{marginBottom: 3 * s}}>
      <Text
        allowFontScaling={false}
        style={[styles.label, {fontSize: 6.8 * s, lineHeight: 9 * s, letterSpacing: 0.5 * s}]}
        numberOfLines={1}>
        {label}
      </Text>
      <Text
        allowFontScaling={false}
        style={[styles.value, {fontSize: size * s, lineHeight: (size + 3) * s, fontWeight: weight}]}
        numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

export const MemberCard = forwardRef<CardViewRef, MemberCardProps>(function MemberCardView(
  {profile, width = 340},
  ref,
) {
  const s = width / 340;
  const height = width / CARD_RATIO;
  const fr = (profile.language ?? 'fr') === 'fr';
  const initials = `${(profile.prenom || 'M')[0]}${(profile.nom || '')[0] || ''}`.toUpperCase();
  const dash = '—';
  const qr = Math.round(50 * s);

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[
        styles.card,
        {width, height, borderRadius: 14 * s},
      ]}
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
          opacity: 0.06,
        }}
        resizeMode="contain"
      />

      {/* Bandeau blanc : logo + nom */}
      <View style={[styles.band, {height: 44 * s, paddingHorizontal: 12 * s, gap: 8 * s}]}>
        <Image source={LOGO} style={{width: 46 * s, height: 33 * s}} resizeMode="contain" />
        <View style={styles.flex}>
          <Text
            allowFontScaling={false}
            style={[styles.brand, {fontSize: 13 * s, letterSpacing: 1.4 * s}]}>
            DSI ACADEMY
          </Text>
        </View>
        <Text
          allowFontScaling={false}
          style={[styles.tag, {fontSize: 8 * s, letterSpacing: 1 * s}]}>
          {fr ? 'CARTE DE MEMBRE' : 'MEMBER CARD'}
        </Text>
      </View>
      <View style={{height: 2.5 * s, backgroundColor: pal.gold}} />

      {/* Corps */}
      <View style={[styles.body, {paddingHorizontal: 12 * s, paddingTop: 8 * s, gap: 11 * s}]}>
        <View
          style={[
            styles.photo,
            {
              width: 80 * s,
              height: 104 * s,
              borderRadius: 6 * s,
              borderWidth: 1.5 * s,
            },
          ]}>
          {profile.photoUrl ? (
            <Image
              source={{uri: profile.photoUrl}}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
          ) : (
            <Text
              allowFontScaling={false}
              style={[styles.initials, {fontSize: 30 * s, lineHeight: 36 * s}]}>
              {initials}
            </Text>
          )}
        </View>

        <View style={styles.flex}>
          <View style={styles.topRow}>
            <View style={[styles.flex, {paddingRight: 6 * s}]}>
              <Field s={s} label={fr ? 'NOM' : 'LAST NAME'} value={profile.nom || dash} size={12.5} weight="800" />
              <Field
                s={s}
                label={fr ? 'PRÉNOM(S)' : 'FIRST NAME(S)'}
                value={profile.prenom || dash}
                size={12.5}
                weight="800"
              />
            </View>
            {profile.inviteLink ? (
              <View style={[styles.qr, {width: qr + 6 * s, height: qr + 6 * s, padding: 3 * s}]}>
                <QRCode
                  value={profile.inviteLink}
                  size={qr}
                  color={pal.navy}
                  backgroundColor={pal.white}
                  ecl="M"
                  quietZone={0}
                />
              </View>
            ) : null}
          </View>
          <View style={styles.row}>
            <View style={styles.flex}>
              <Field s={s} label={fr ? 'N° MEMBRE' : 'MEMBER NO.'} value={profile.identifiantDsi || dash} />
            </View>
            <View style={styles.flex}>
              <Field s={s} label={fr ? 'NIVEAU' : 'LEVEL'} value={profile.levelLabel || dash} />
            </View>
          </View>
          <View style={styles.row}>
            <View style={styles.flex}>
              <Field s={s} label={fr ? 'PAYS' : 'COUNTRY'} value={profile.pays || dash} />
            </View>
            <View style={styles.flex}>
              <Field s={s} label="WHATSAPP" value={profile.whatsapp || dash} />
            </View>
          </View>
          <Field s={s} label={fr ? 'E-MAIL' : 'E-MAIL'} value={profile.email || dash} size={9.5} />
        </View>
      </View>

      {/* Pied */}
      <View style={[styles.footer, {paddingHorizontal: 12 * s, paddingBottom: 6 * s}]}>
        <Text allowFontScaling={false} style={[styles.foot, {fontSize: 7.5 * s}]}>
          {profile.codeParrainage
            ? `${fr ? 'Code parrainage' : 'Referral code'} : ${profile.codeParrainage}`
            : ' '}
        </Text>
        <Text allowFontScaling={false} style={[styles.foot, {fontSize: 7.5 * s}]}>
          {profile.inviteLink ? (fr ? 'Scannez pour nous rejoindre' : 'Scan to join us') : ' '}
        </Text>
      </View>
      <View style={{height: 4 * s, backgroundColor: pal.navy}} />
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    backgroundColor: pal.paper,
    borderWidth: 1,
    borderColor: pal.paperBorder,
  },
  flex: {flex: 1},
  band: {backgroundColor: pal.white, flexDirection: 'row', alignItems: 'center'},
  brand: {color: pal.navy, fontWeight: '800'},
  tag: {color: pal.gold, fontWeight: '800'},
  body: {flex: 1, flexDirection: 'row'},
  photo: {
    overflow: 'hidden',
    backgroundColor: pal.navy,
    borderColor: pal.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {color: pal.white, fontWeight: '800'},
  topRow: {flexDirection: 'row', alignItems: 'flex-start'},
  qr: {backgroundColor: pal.white, borderRadius: 4, alignItems: 'center', justifyContent: 'center'},
  row: {flexDirection: 'row'},
  label: {color: pal.muted, fontWeight: '700'},
  value: {color: pal.ink},
  footer: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  foot: {color: pal.muted, fontWeight: '600'},
});
