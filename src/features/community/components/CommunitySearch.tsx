/** Recherche en pilule (site : .cmx-search) : loupe, champ, anneau doré au focus. */

import React, {useState} from 'react';
import {TextInput, View} from 'react-native';
import {Icon, textStyle, touch, useTheme} from '@shared/designsystem';

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  onSubmitEditing?: () => void;
  testID?: string;
};

export function CommunitySearch({value, onChangeText, placeholder, onSubmitEditing, testID}: Props) {
  const theme = useTheme();
  const {colors, spacing, radii} = theme;
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={{
        flex: 1,
        minWidth: 200,
        minHeight: touch.min,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: focused ? colors.goldPrestige : colors.borderLight,
        backgroundColor: colors.bgSurface,
      }}>
      <Icon name="SearchIcon" size={20} color={colors.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={onSubmitEditing}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        testID={testID}
        style={[textStyle(theme, 'field'), {flex: 1, paddingVertical: 0, color: colors.textPrimary}]}
      />
    </View>
  );
}
