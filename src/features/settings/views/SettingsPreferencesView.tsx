import React, {useSyncExternalStore} from 'react';
import {View, Pressable, StyleSheet} from 'react-native';
import {Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {preferencesStore} from '@shared/preferences';
import type {ThemePreference} from '@shared/designsystem/theme/themePreferences';
import {
  Reveal,
  SettingsGroup,
  SettingsHero,
  SettingsLabel,
  SettingsScaffold,
  SettingsSwitchRow,
} from '../components/SettingsKit';

function Segment({
  options,
  value,
  onChange,
}: {
  options: {id: string; label: string}[];
  value: string;
  onChange: (id: string) => void;
}) {
  const {colors, radii} = useTheme();
  return (
    <View
      style={[styles.view1, {borderRadius: radii.md + 4, backgroundColor: colors.bgSurfaceAlt}]}>
      {options.map(o => {
        const active = o.id === value;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            accessibilityRole="button"
            accessibilityState={{selected: active}}
            style={[
              styles.pressable5,
              active ? {backgroundColor: colors.bgSurface} : styles.pressable1,
              active ? styles.pressable2 : styles.pressable3,
              active ? {borderColor: colors.goldBorder} : styles.pressable4,
              {borderRadius: radii.md},
            ]}>
            <Text
              style={[
                styles.text3,
                active ? styles.text1 : styles.text2,
                {color: active ? colors.textPrimary : colors.textSecondary},
              ]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );}

export function SettingsPreferencesView({onBack}: {onBack: () => void}) {
  const {t, i18n} = useTranslation();
  const prefs = useSyncExternalStore(
    preferencesStore.subscribe,
    () => preferencesStore.get(),
  );

  const setLang = (language: 'fr' | 'en') => {
    preferencesStore.set({language});
    i18n.changeLanguage(language);
  };
  const setTheme = (theme: ThemePreference) => preferencesStore.set({theme});
  const toggleMotion = (value: boolean) => preferencesStore.set({reduceMotion: value});


  return (
    <SettingsScaffold
      title={t('settings.hub.appearance', {defaultValue: 'Apparence et langue'})}
      onBack={onBack}
      backLabel={t('settings.back')}
      testID="screen-settings-preferences">
      <SettingsHero
        icon="SunIcon"
        title={t('settings.hub.appearance', {defaultValue: 'Apparence et langue'})}
        text={t('settings.hub.appearanceHeroText', {defaultValue: 'Adaptez DSI Academy à votre confort : langue, thème et animations.'})}
      />

      <Reveal index={1}>
        <SettingsLabel>{t('settings.language', {defaultValue: 'Langue'})}</SettingsLabel>
      </Reveal>
      <Reveal index={2}>
        <SettingsGroup>
          <Segment
            value={prefs.language}
            onChange={id => setLang(id as 'fr' | 'en')}
            options={[
              {id: 'fr', label: 'Français'},
              {id: 'en', label: 'English'},
            ]}
          />
        </SettingsGroup>
      </Reveal>

      <Reveal index={3}>
        <SettingsLabel>{t('settings.theme', {defaultValue: 'Thème'})}</SettingsLabel>
      </Reveal>
      <Reveal index={4}>
        <SettingsGroup>
          <Segment
            value={prefs.theme}
            onChange={id => setTheme(id as ThemePreference)}
            options={[
              {id: 'light', label: t('settings.themeLight', {defaultValue: 'Clair'})},
              {id: 'dark', label: t('settings.themeDark', {defaultValue: 'Sombre'})},
              {id: 'system', label: t('settings.themeSystem', {defaultValue: 'Système'})},
            ]}
          />
        </SettingsGroup>
      </Reveal>

      <Reveal index={5}>
        <SettingsGroup>
          <SettingsSwitchRow
            icon="ActivityIcon"
            title={t('settings.reduceMotion', {defaultValue: 'Réduire les animations'})}
            desc={t('settings.preferences.motionDesc')}
            value={prefs.reduceMotion}
            onValueChange={toggleMotion}
            testID="settings-reduce-motion"
          />
        </SettingsGroup>
      </Reveal>
    </SettingsScaffold>
  );
}

const styles = StyleSheet.create({
  view1: {flexDirection: 'row', gap: 4, padding: 4, margin: 14},
  pressable1: {backgroundColor: 'transparent'},
  pressable2: {borderWidth: 1},
  pressable3: {borderWidth: 0},
  pressable4: {borderColor: 'transparent'},
  pressable5: {flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center'},
  text1: {fontWeight: '700'},
  text2: {fontWeight: '500'},
  text3: {fontSize: 15},
});
