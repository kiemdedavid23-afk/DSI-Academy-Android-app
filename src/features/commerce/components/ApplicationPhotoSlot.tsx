/**
 * Emplacement d'une photo de la candidature : aperçu, état d'envoi, boutons
 * appareil photo et galerie. Les textes viennent de mp.apply.slots.* ; le
 * message d'erreur est une clé i18n posée par le store.
 */

import React from 'react';
import {Image, View, StyleSheet} from 'react-native';
import {Button, Icon, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import type {ApplicationSlot} from '../logic/applicationDraft';
import type {PickSource} from '../store/pickImage';

export type ApplicationPhotoSlotProps = {
  /** Clé du créneau : logo, id_front, id_back, id_selfie. */
  slotKey: 'logo' | 'id_front' | 'id_back' | 'id_selfie';
  slot: ApplicationSlot;
  onPick: (source: PickSource) => void;
};

export function ApplicationPhotoSlot({
  slotKey,
  slot,
  onPick,
}: ApplicationPhotoSlotProps) {
  const {t} = useTranslation();
  const {colors, spacing, radii} = useTheme();
  const L = `mp.apply.slots`;
  const uploading = slot.status === 'uploading';
  const done = slot.status === 'done';
  const hasPhoto = slot.uri !== null;

  return (
    <View
      testID={`apply-slot-${slotKey}`}
      style={[
        styles.view1,
        {backgroundColor: colors.bgSurface, borderColor: colors.borderLight, borderRadius: radii.md, gap: spacing.md, padding: spacing.md},
      ]}>
      <View>
        <Text variant="subtitle">{t(`${L}.${slotKey}.label`)}</Text>
        <Text variant="bodySmall" color="secondary">
          {t(`${L}.${slotKey}.hint`)}
        </Text>
      </View>

      {hasPhoto ? (
        <Image
          source={{uri: slot.uri ?? undefined}}
          accessibilityIgnoresInvertColors
          resizeMode="cover"
          style={[
            styles.image4,
            slotKey === 'logo' ? styles.image1 : {aspectRatio: 4 / 3},
            slotKey === 'logo' ? styles.image2 : styles.image3,
            {borderRadius: radii.md},
          ]}
        />
      ) : null}

      {uploading ? (
        <Text variant="bodySmall" color="secondary" testID={`apply-slot-${slotKey}-uploading`}>
          {t(`${L}.uploading`)}
        </Text>
      ) : null}
      {done ? (
        <View style={[styles.view2, {gap: spacing.xs}]}>
          <Icon name="CheckIcon" size={18} color={colors.success} />
          <Text variant="bodySmall" color="success">
            {t(`${L}.done`)}
          </Text>
        </View>
      ) : null}
      {slot.errorKey ? (
        <Text
          variant="bodySmall"
          color="error"
          accessibilityLiveRegion="polite"
          testID={`apply-slot-${slotKey}-error`}>
          {t(slot.errorKey)}
        </Text>
      ) : null}

      <View style={[styles.view3, {gap: spacing.sm}]}>
        <Button
          variant="secondary"
          label={t(`${L}.camera`)}
          onPress={() => onPick('camera')}
          disabled={uploading}
          style={styles.button1}
          testID={`apply-slot-${slotKey}-camera`}
        />
        <Button
          variant="secondary"
          label={t(
            slot.status === 'error' && hasPhoto
              ? `${L}.retry`
              : done
              ? `${L}.change`
              : `${L}.gallery`,
          )}
          onPress={() => onPick('gallery')}
          disabled={uploading}
          style={styles.button1}
          testID={`apply-slot-${slotKey}-gallery`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {borderWidth: 1},
  image1: {aspectRatio: 1},
  image2: {width: 140},
  image3: {width: '100%'},
  image4: {alignSelf: 'center'},
  view2: {alignItems: 'center', flexDirection: 'row'},
  view3: {flexDirection: 'row'},
  button1: {flex: 1},
});
