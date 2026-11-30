/**
 * Fenêtre code cadeau (site GiftCodeOverlay).
 */

import React, {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import type {ComponentRef} from 'react';
import {
  Modal,
  View,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import {Text, useTheme, Icon} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {bannerStore} from '@shared/store';
import {ShellBanner} from '../../../shell/components/ShellBanner';
import {giftCodeStore} from '../store/giftCodeStore';

type Props = {
  visible: boolean;
  onClose: () => void;
};

export function GiftCodeOverlay({visible, onClose}: Props) {
  const {t, i18n} = useTranslation();
  const {colors, radii} = useTheme();
  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'fr-FR';
  const [code, setCode] = useState('');
  const {submitting, errorKey, errorMessage, successAmount} = useSyncExternalStore(
    giftCodeStore.subscribe,
    giftCodeStore.getState,
  );
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (!visible) {
      return undefined;
    }
    setCode('');
    giftCodeStore.reset();
    const timer = setTimeout(() => inputRef.current?.focus(), 300);
    return () => clearTimeout(timer);
  }, [visible]);

  // Seule la saisie vide reste sous le champ ; le reste (Worker, réseau) va en bannière.
  const emptyError = errorKey === 'dsi.gift.errors.empty';
  useEffect(() => {
    if (errorMessage) {
      bannerStore.notify({tone: 'error', type: 'gift-error', message: errorMessage});
    } else if (errorKey && errorKey !== 'dsi.gift.errors.empty') {
      bannerStore.notify({tone: 'error', type: 'gift-error', message: t(errorKey)});
    }
  }, [errorMessage, errorKey, t]);

  const submit = () => {
    giftCodeStore.submit(code);
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.keyboardAvoidingView1, {backgroundColor: colors.overlay}]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View
          style={[styles.view1, {backgroundColor: colors.bgSurface, borderRadius: radii.lg}]}
          accessibilityViewIsModal>
          <View style={styles.view2}>
            <Text style={[styles.text1, {color: colors.textPrimary}]}>
              {successAmount != null
                ? t('dsi.gift.successTitle')
                : t('dsi.gift.title', {defaultValue: t('dsi.giftBannerTitle')})}
            </Text>
            <Pressable onPress={onClose} accessibilityLabel={t('common.close')}>
              <Icon name="CloseIcon" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          {successAmount != null ? (
            <View accessibilityRole="summary">
              <Text style={[styles.text2, {color: colors.success}]}>
                {t('dsi.gift.successAmount', {
                  amount: new Intl.NumberFormat(locale).format(successAmount),
                })}
              </Text>
            </View>
          ) : (
            <>
              <Text style={[styles.text3, {color: colors.textSecondary}]}>
                {t('dsi.gift.label')}
              </Text>
              <TextInput
                ref={inputRef}
                value={code}
                onChangeText={setCode}
                maxLength={64}
                autoCapitalize="characters"
                autoCorrect={false}
                autoComplete="off"
                style={[styles.textInput1, {borderColor: colors.borderLight, color: colors.textPrimary}]}
                testID="gift-code-input"
              />
              {emptyError ? (
                <Text style={{color: colors.error}} accessibilityRole="alert">
                  {t('dsi.gift.errors.empty')}
                </Text>
              ) : null}
              <Pressable
                onPress={submit}
                disabled={submitting}
                style={[
                  styles.pressable3,
                  submitting ? styles.pressable1 : styles.pressable2,
                  {backgroundColor: colors.bgDarkPremium},
                ]}
                testID="gift-submit">
                {submitting ? (
                  <ActivityIndicator color={colors.goldPrestige} />
                ) : (
                  <Text style={[styles.text4, {color: colors.goldPrestige}]}>
                    {t('dsi.gift.submit', {defaultValue: t('dsi.giftOpen')})}
                  </Text>
                )}
              </Pressable>
            </>
          )}
        </View>
        <ShellBanner />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardAvoidingView1: {flex: 1, justifyContent: 'center', padding: 20},
  view1: {padding: 20, gap: 12},
  view2: {flexDirection: 'row', justifyContent: 'space-between'},
  text1: {fontFamily: 'Fraunces-Bold', fontSize: 18},
  text2: {fontWeight: '700', fontSize: 16},
  text3: {fontSize: 13},
  textInput1: {borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 16},
  pressable1: {opacity: 0.6},
  pressable2: {opacity: 1},
  pressable3: {padding: 14, borderRadius: 10, alignItems: 'center'},
  text4: {fontWeight: '700'},
});
