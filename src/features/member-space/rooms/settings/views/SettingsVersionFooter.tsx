import React from 'react';
import {Text, useTheme} from '@shared/designsystem';
import {APP_VERSION} from '@core/config/appInfo';
import {StyleSheet} from 'react-native';

export function SettingsVersionFooter() {
  const {colors} = useTheme();
  return (
    <Text style={[styles.text1, {color: colors.textMuted}]}>
      DSI Academy · v{APP_VERSION}
    </Text>
  );
}

const styles = StyleSheet.create({
  text1: {textAlign: 'center', fontSize: 13},
});
