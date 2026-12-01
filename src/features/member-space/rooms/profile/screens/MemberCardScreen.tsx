/**
 * « Ma carte » : la carte membre en grand sur une feuille blanche, prête pour
 * l'impression, avec le bouton Télécharger (formats en éventail).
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
import type {View as RNView} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {Icon, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {MemberCard} from '../../../components/MemberCard';
import {useMemberCardData} from '../../../components/useMemberCardData';
import {DownloadFormatFan} from '../../../components/DownloadFormatFan';
import {EXPORT_FORMATS} from '../../../components/memberCardExport';

export function MemberCardScreen() {
  const {t} = useTranslation();
  const {colors, radii, glass} = useTheme();
  const navigation = useNavigation<any>();
  const {width: screenW} = useWindowDimensions();
  const {ready, card, subscriptionActive} = useMemberCardData();
  const cardRef = useRef<RNView | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savedName, setSavedName] = useState('');

  const cardWidth = Math.min(screenW - 64, 420);

  const onSelect = async (id: string) => {
    const format = EXPORT_FORMATS.find(f => f.id === id);
    if (!format || !card) {
      return;
    }
    setBusyId(id);
    setSavedName('');
    try {
      const fileBase = `Carte-DSI-${card.identifiantDsi || 'membre'}`.replace(/[^\w-]+/g, '_');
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
    <ScrollView
      style={styles.fill}
      contentContainerStyle={styles.content}
      testID="screen-member-card">
      <Pressable
        onPress={() => navigation.goBack()}
        accessibilityRole="button"
        style={[styles.back, {backgroundColor: glass.bg, borderColor: glass.border, borderRadius: radii.md}]}>
        <Icon name="ChevronLeftIcon" size={18} color={colors.textPrimary} />
        <Text style={[styles.backText, {color: colors.textPrimary}]}>
          {t('common.back', {defaultValue: 'Retour'})}
        </Text>
      </Pressable>

      <View style={[styles.sheet, {borderRadius: radii.lg}]}>
        <Text style={styles.sheetTitle}>
          {t('profile.card.title', {defaultValue: 'Ma carte de membre'})}
        </Text>
        {ready && card ? (
          <MemberCard
            ref={cardRef}
            profile={card}
            subscriptionActive={subscriptionActive}
            width={cardWidth}
          />
        ) : (
          <ActivityIndicator color={colors.bluePrimary} style={styles.loader} />
        )}
        <Text style={styles.sheetHint}>
          {t('profile.card.hint', {
            defaultValue: 'Format réel 85,6 × 54 mm (carte bancaire)',
          })}
        </Text>
      </View>

      {savedName ? (
        <Text accessibilityRole="alert" style={[styles.saved, {color: colors.success}]}>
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
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1, backgroundColor: 'transparent'},
  content: {padding: 16, paddingBottom: 40, gap: 20},
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  backText: {fontSize: 14, fontWeight: '600'},
  sheet: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    gap: 16,
    elevation: 3,
  },
  sheetTitle: {fontSize: 15, fontWeight: '700', color: '#0F172A'},
  sheetHint: {fontSize: 12, color: '#64748B'},
  loader: {marginVertical: 60},
  saved: {textAlign: 'center', fontSize: 13.5, fontWeight: '600'},
});
