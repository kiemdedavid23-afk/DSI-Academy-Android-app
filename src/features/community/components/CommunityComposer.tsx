/** Saisie d'une discussion (site : .cmx-composer) : champ arrondi et bouton d'envoi rond, or sur fond sombre. */

import React from 'react';
import {Pressable, TextInput, View, StyleSheet} from 'react-native';
import {Icon, Text, textStyle, touch, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';

const COUNTER_FROM = 3500;

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  onSend: () => void;
  placeholder: string;
  maxLength: number;
  sending: boolean;
  testIDPrefix: string;
};

export function CommunityComposer({
  value,
  onChangeText,
  onSend,
  placeholder,
  maxLength,
  sending,
  testIDPrefix,
}: Props) {
  const {t} = useTranslation();
  const theme = useTheme();
  const {colors, spacing} = theme;
  const disabled = sending || value.trim().length === 0;
  return (
    <View style={[styles.view1, {borderColor: colors.borderLight, backgroundColor: colors.bgSurface}]}>
      <View style={[styles.view2, {gap: spacing.sm, padding: spacing.md}]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={placeholder}
          multiline
          maxLength={maxLength}
          editable={!sending}
          testID={`${testIDPrefix}-input`}
          style={[
            textStyle(theme, 'field'),
            styles.textInput1,
            {minHeight: touch.min, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderColor: colors.borderLight, backgroundColor: colors.bgSurfaceAlt, color: colors.textPrimary},
          ]}
        />
        <Pressable
          onPress={onSend}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={t('communityApp.chat.send')}
          accessibilityState={{disabled}}
          testID={`${testIDPrefix}-send`}
          style={[
            styles.pressable3,
            disabled ? styles.pressable1 : styles.pressable2,
            {width: touch.min, height: touch.min, borderRadius: touch.min / 2, borderColor: colors.goldBorder, backgroundColor: colors.bgDarkPremium},
          ]}>
          <Icon name="ArrowRightIcon" size={20} color={colors.goldPrestige} />
        </Pressable>
      </View>
      {value.length >= COUNTER_FROM ? (
        <Text variant="micro" color="muted" style={[
          styles.text1,
          {paddingHorizontal: spacing.lg, paddingBottom: spacing.sm},
        ]}>
          {t('communityApp.chat.counter', {count: value.length, max: maxLength})}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  view1: {borderTopWidth: 1},
  view2: {flexDirection: 'row', alignItems: 'flex-end'},
  textInput1: {flex: 1, maxHeight: 120, borderRadius: 22, borderWidth: 1},
  pressable1: {opacity: 0.45},
  pressable2: {opacity: 1},
  pressable3: {alignItems: 'center', justifyContent: 'center', borderWidth: 1},
  text1: {alignSelf: 'flex-end'},
});
