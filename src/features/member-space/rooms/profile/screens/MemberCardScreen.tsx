/**
 * « Ma carte » : la carte membre en grand sur un fond bleu marine sobre, avec le
 * bouton Télécharger (formats en éventail).
 */

import React, {useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {useNavigation} from '@react-navigation/native';
import {Icon, Text, memberCardPalette as pal} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {MemberCard, type CardViewRef} from '../../../components/MemberCard';
import {useMemberCardData} from '../../../components/useMemberCardData';
import {DownloadFormatFan} from '../../../components/DownloadFormatFan';
import {EXPORT_FORMATS} from '../../../components/memberCardExport';

export function MemberCardScreen() {
  const {t} = useTranslation();
  const navigation = useNavigation<any>();
  const {width: screenW} = useWindowDimensions();
  const {ready, card} = useMemberCardData();
  const cardRef = useRef<CardViewRef | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savedName, setSavedName] = useState('');

  const cardWidth = Math.min(screenW - 32, 460);

  const onSelect = async (id: string) => {
    const format = EXPORT_FORMATS.find(f => f.id === id);
    if (!format || !card) {
      return;
    }
    setBusyId(id);
    setSavedName('');
    try {
      const clean = (v: string) =>
        v
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .trim()
          .replace(/[^\w]+/g, '_')
          .replace(/^_+|_+$/g, '');
      const parts = [clean(card.nom || ''), clean(card.prenom || '')].filter(Boolean);
      const fileBase = parts.length ? `Carte-${parts.join('-')}` : 'Carte-DSI-membre';
      const name = await format.run({cardRef, fileBase});
      setSavedName(name);
    } catch {
      Alert.alert(
        t('profile.card.exportError', {
          defaultValue: 'Le téléchargement a échoué. Réessayez.',
        }),
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={styles.fill} testID="screen-member-card">
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="cardPageBg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={pal.bgStart} />
            <Stop offset="100%" stopColor={pal.bgEnd} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#cardPageBg)" />
      </Svg>

      <ScrollView style={styles.fill} contentContainerStyle={styles.content}>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          style={styles.back}>
          <Icon name="ChevronLeftIcon" size={18} color={pal.onDark} />
          <Text style={styles.backText}>{t('common.back', {defaultValue: 'Retour'})}</Text>
        </Pressable>

        <Text style={styles.title}>
          {t('profile.card.title', {defaultValue: 'Ma carte de membre'})}
        </Text>

        <View style={[styles.cardShadow, {width: cardWidth}]}>
          {ready && card ? (
            <MemberCard ref={cardRef} profile={card} width={cardWidth} />
          ) : (
            <ActivityIndicator color={pal.navy} style={styles.loader} />
          )}
        </View>

        <Text style={styles.hint}>
          {t('profile.card.hint', {
            defaultValue: 'Format réel 85,6 × 54 mm (carte bancaire)',
          })}
        </Text>

        {savedName ? (
          <Text accessibilityRole="alert" style={styles.saved}>
            {t('profile.card.saved', {
              defaultValue: 'Enregistré dans Téléchargements : {{name}}',
              name: savedName,
            })}
          </Text>
        ) : null}

        <DownloadFormatFan
          formats={EXPORT_FORMATS}
          busyId={busyId}
          onSelect={onSelect}
          label={t('profile.card.download', {defaultValue: 'Télécharger'})}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1},
  content: {padding: 16, paddingBottom: 40, gap: 18, alignItems: 'center'},
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 8,
  },
  backText: {fontSize: 14, fontWeight: '600', color: pal.onDark},
  title: {fontSize: 18, fontWeight: '700', color: pal.onDark},
  cardShadow: {
    borderRadius: 16,
    backgroundColor: pal.paper,
    elevation: 12,
    minHeight: 120,
    justifyContent: 'center',
  },
  loader: {marginVertical: 40},
  hint: {fontSize: 12.5, color: pal.onDarkMuted},
  saved: {textAlign: 'center', fontSize: 13.5, fontWeight: '600', color: pal.savedText},
});
