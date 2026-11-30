/** Saisie d'une discussion (site : .cmx-composer) : champ arrondi et bouton d'envoi rond, or sur fond sombre. */

import React from 'react';
import {Pressable, TextInput, View} from 'react-native';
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
    <View style={{borderTopWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.bgSurface}}>
      <View style={{flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, padding: spacing.md}}>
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
            {
              flex: 1,
              minHeight: touch.min,
              maxHeight: 120,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.sm,
              borderRadius: 22,
              borderWidth: 1,
              borderColor: colors.borderLight,
              backgroundColor: colors.bgSurfaceAlt,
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
          style={{
            width: touch.min,
            height: touch.min,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: touch.min / 2,
            borderWidth: 1,
            borderColor: colors.goldBorder,
            backgroundColor: colors.bgDarkPremium,
            opacity: disabled ? 0.45 : 1,
          }}>
          <Icon name="ArrowRightIcon" size={20} color={colors.goldPrestige} />
        </Pressable>
      </View>
      {value.length >= COUNTER_FROM ? (
        <Text variant="micro" color="muted" style={{alignSelf: 'flex-end', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm}}>
          {t('communityApp.chat.counter', {count: value.length, max: maxLength})}
        </Text>
      ) : null}
    </View>
  );
}
