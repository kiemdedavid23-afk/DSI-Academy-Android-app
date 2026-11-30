/**
 * Saisie d'une discussion (site : .cmx-composer) : champ en pilule et bouton d'envoi rond.
 * Le bouton est doré quand on peut envoyer, discret sinon.
 */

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
    <View style={[styles.wrap, {backgroundColor: colors.bgApp, borderColor: colors.borderLight}]}>
      <View style={[styles.row, {gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm}]}>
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
            styles.input,
            {
              minHeight: touch.min,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.sm,
              borderColor: colors.borderLight,
              backgroundColor: colors.bgSurface,
              color: colors.textPrimary,
            },
          ]}
        />
        <Pressable
          onPress={onSend}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={t('communityApp.chat.send')}
          accessibilityState={{disabled}}
          testID={`${testIDPrefix}-send`}
          style={({pressed}) => [
            styles.send,
            {
              width: touch.min,
              height: touch.min,
              borderRadius: touch.min / 2,
              backgroundColor: disabled ? colors.bgSurfaceAlt : colors.goldPrestige,
              opacity: pressed ? 0.85 : 1,
            },
          ]}>
          <Icon name="ArrowRightIcon" size={20} color={disabled ? colors.textMuted : colors.bgDarkPremium} />
        </Pressable>
      </View>
      {value.length >= COUNTER_FROM ? (
        <Text
          variant="micro"
          color="muted"
          style={[styles.counter, {paddingHorizontal: spacing.lg, paddingBottom: spacing.sm}]}>
          {t('communityApp.chat.counter', {count: value.length, max: maxLength})}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {borderTopWidth: StyleSheet.hairlineWidth},
  row: {flexDirection: 'row', alignItems: 'flex-end'},
  input: {flex: 1, maxHeight: 120, borderRadius: 22, borderWidth: 1},
  send: {alignItems: 'center', justifyContent: 'center'},
  counter: {alignSelf: 'flex-end'},
});
