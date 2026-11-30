/**
 * Paramètres des échanges : taille du texte, arrondi des bulles, thème de couleur
 * (fonds dessinés par le code) et bascule du mode nuit. Aperçu en direct.
 * Réglages stockés sur l'appareil, valables pour toutes les discussions.
 */

import React from 'react';
import {Pressable, ScrollView, View, StyleSheet} from 'react-native';
import {Icon, Text, useTheme} from '@shared/designsystem';
import {useTranslation} from '@shared/i18n';
import {preferencesStore} from '@shared/preferences';
import {ChatBackground} from '../components/ChatBackground';
import {CommunityBubble} from '../components/CommunityBubble';
import {CommunityButton} from '../components/CommunityButton';
import {CommunitySlider} from '../components/CommunitySlider';
import {CHAT_THEMES} from '../chatTheme/chatThemes';
import {
  chatThemeStore,
  RADIUS_MAX,
  RADIUS_MIN,
  TEXT_SIZE_MAX,
  TEXT_SIZE_MIN,
  useChatTheme,
} from '../store/chatThemeStore';

export function CommunityChatThemeScreen() {
  const {t} = useTranslation();
  const {colors, spacing, radii, glass, isDark} = useTheme();
  const {theme, themeId, textSize, radius} = useChatTheme();

  const card = {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: glass.border,
    backgroundColor: glass.bg,
    overflow: 'hidden' as const,
  };

  return (
    <ScrollView
      contentContainerStyle={{padding: spacing.lg, gap: spacing.lg}}
      testID="screen-community-chat-theme">
      <View style={card}>
        <View style={{padding: spacing.lg, gap: spacing.xs}}>
          <Text variant="cardTitle" color="gold" accessibilityRole="header">
            {t('communityApp.chatTheme.textSize')}
          </Text>
          <CommunitySlider
            value={textSize}
            min={TEXT_SIZE_MIN}
            max={TEXT_SIZE_MAX}
            onChange={v => { chatThemeStore.set({textSize: v}); }}
            accessibilityLabel={t('communityApp.chatTheme.textSize')}
            testID="community-chattheme-textsize"
          />
        </View>
        <ChatBackground theme={theme} style={{padding: spacing.lg, gap: spacing.xs}}>
          <CommunityBubble
            mine={false}
            author={t('communityApp.chatTheme.previewAuthor')}
            body={t('communityApp.chatTheme.previewIn')}
            time="10:19"
          />
          <CommunityBubble mine body={t('communityApp.chatTheme.previewOut')} time="10:34" />
        </ChatBackground>
        <View style={{padding: spacing.lg}}>
          <CommunityButton
            label={t('communityApp.chatTheme.reset')}
            onPress={() => { chatThemeStore.reset(); }}
            testID="community-chattheme-reset"
          />
        </View>
      </View>

      <View style={card}>
        <View style={{padding: spacing.lg, gap: spacing.md}}>
          <Text variant="cardTitle" color="gold" accessibilityRole="header">
            {t('communityApp.chatTheme.colorTheme')}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{marginHorizontal: -spacing.lg}}
            contentContainerStyle={{paddingHorizontal: spacing.lg, gap: spacing.md}}>
            {CHAT_THEMES.map(th => {
              const on = th.id === themeId;
              return (
                <Pressable
                  key={th.id}
                  onPress={() => { chatThemeStore.set({themeId: th.id}); }}
                  accessibilityRole="radio"
                  accessibilityState={{checked: on}}
                  accessibilityLabel={t(`communityApp.chatTheme.themes.${th.id}`)}
                  testID={`community-chattheme-${th.id}`}
                  style={[styles.pressable2, on ? {borderColor: colors.goldPrestige} : styles.pressable1]}>
                  <ChatBackground
                    theme={th}
                    style={styles.chatBackground1}>
                    <View style={[styles.view1, {backgroundColor: th.out}]} />
                    <View style={[styles.view2, {backgroundColor: th.inBg}]} />
                  </ChatBackground>
                  <Text variant="micro" color={on ? 'primary' : 'secondary'} style={styles.text1}>
                    {t(`communityApp.chatTheme.themes.${th.id}`)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
        <Pressable
          onPress={() => { preferencesStore.setTheme(isDark ? 'light' : 'dark'); }}
          accessibilityRole="switch"
          accessibilityState={{checked: isDark}}
          testID="community-chattheme-night"
          style={[
            styles.pressable3,
            {gap: spacing.lg, paddingHorizontal: spacing.lg, borderTopColor: colors.borderLight},
          ]}>
          <Icon name={isDark ? 'SunIcon' : 'MoonIcon'} size={22} color={colors.goldPrestige} />
          <Text variant="bodyMedium" style={styles.text2}>
            {isDark ? t('communityApp.chatTheme.dayMode') : t('communityApp.chatTheme.nightMode')}
          </Text>
        </Pressable>
      </View>

      <View style={card}>
        <View style={{padding: spacing.lg, gap: spacing.xs}}>
          <Text variant="cardTitle" color="gold" accessibilityRole="header">
            {t('communityApp.chatTheme.corners')}
          </Text>
          <CommunitySlider
            value={radius}
            min={RADIUS_MIN}
            max={RADIUS_MAX}
            onChange={v => { chatThemeStore.set({radius: v}); }}
            accessibilityLabel={t('communityApp.chatTheme.corners')}
            testID="community-chattheme-radius"
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pressable1: {borderColor: 'transparent'},
  pressable2: {padding: 3, borderRadius: 18, borderWidth: 2},
  chatBackground1: {
    width: 92,
    height: 128,
    borderRadius: 14,
    padding: 10,
    justifyContent: 'center',
    gap: 8,
  },
  view1: {height: 20, width: '78%', alignSelf: 'flex-end', borderRadius: 10},
  view2: {height: 20, width: '70%', borderRadius: 10},
  text1: {textAlign: 'center', paddingTop: 4},
  pressable3: {minHeight: 56, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1},
  text2: {flex: 1},
});
