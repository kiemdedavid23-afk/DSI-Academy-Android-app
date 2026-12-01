/**
 * Menu ⋮ de la page Profil : il prend la place de l'horloge dans l'en-tête de
 * l'Espace membre, uniquement sur cette page. Il regroupe les actions sur la photo.
 */

import React, {useState, useSyncExternalStore} from 'react';
import {Alert, Modal, Pressable, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {communityMeStore} from '@shared/store';
import {DotsGlyph} from './ProfileIcons';
import {changeProfilePhoto, removeProfilePhoto} from '../profilePhotoActions';

export function ProfileMenuButton() {
  const {t} = useTranslation();
  const {colors, radii, elevation} = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  const state = useSyncExternalStore(
    cb => communityMeStore.subscribe(() => cb()),
    () => communityMeStore.getState(),
  );
  const hasPhoto = Boolean(state.data?.profile?.avatarUrl);
  const hasProfile = Boolean(state.data?.profile);

  const run = async (fn: () => Promise<string | null>) => {
    setOpen(false);
    const errorKey = await fn();
    if (errorKey) {
      Alert.alert(t(errorKey));
    }
  };

  const items: {key: string; label: string; onPress: () => void; danger?: boolean}[] = [];
  if (hasProfile) {
    items.push({
      key: 'change',
      label: hasPhoto
        ? t('communityProfile.photo.change')
        : t('communityProfile.photo.add'),
      onPress: () => run(changeProfilePhoto),
    });
    if (hasPhoto) {
      items.push({
        key: 'remove',
        label: t('communityProfile.photo.remove'),
        onPress: () => run(removeProfilePhoto),
        danger: true,
      });
    }
  }
  items.push({
    key: 'refresh',
    label: t('profile.menuRefresh', {defaultValue: 'Actualiser le profil'}),
    onPress: () => {
      setOpen(false);
      communityMeStore.load({force: true});
    },
  });

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('profile.menuLabel', {defaultValue: 'Plus d’actions'})}
        hitSlop={8}
        style={styles.btn}
        testID="profile-menu-button">
        <DotsGlyph color={colors.textPrimary} />
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
        <View
          style={[
            styles.menu,
            {
              top: insets.top + 56,
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderLight,
              borderRadius: radii.md,
              elevation: elevation.card,
            },
          ]}
          testID="profile-menu">
          {items.map(item => (
            <Pressable
              key={item.key}
              onPress={item.onPress}
              style={styles.item}
              accessibilityRole="menuitem">
              <Text
                style={[
                  styles.itemText,
                  {color: item.danger ? colors.error : colors.textPrimary},
                ]}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menu: {
    position: 'absolute',
    right: 12,
    minWidth: 220,
    borderWidth: 1,
    paddingVertical: 6,
  },
  item: {paddingVertical: 13, paddingHorizontal: 16},
  itemText: {fontSize: 15, fontWeight: '600'},
});
