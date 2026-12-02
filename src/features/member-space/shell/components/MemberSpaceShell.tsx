/**
 * Coquille Espace membre : fond photo fixe (cover, focal 25%/45%) + en-tête + tiroir.
 * Le fond couvre TOUT l'Espace membre. Écrans enfants en transparent.
 */

import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {View, Image, StyleSheet, useWindowDimensions, AppState} from 'react-native';
import {useNavigation, useNavigationState} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useTheme} from '@shared/designsystem';
import {ShellBanner} from './ShellBanner';
import {connectivityStore, notificationsStore} from '@shared/store';
import {loadHomeDashboard} from '../../rooms/home/store/homeDashboardStore';
import {MemberHeader} from './MemberHeader';
import {ProfileMenuButton} from '../../rooms/profile/components/ProfileMenuButton';
import {MemberDrawer, type MemberRoomId} from './MemberDrawer';
import type {MemberSpaceStackParamList} from '@app/navigation/house-stacks/MemberSpaceStack';

type Nav = NativeStackNavigationProp<MemberSpaceStackParamList>;

const BG = require('@assets/images/member-bg.webp');

// Dimensions connues du fichier member-bg.webp (site public/)
const IMG_W = 1200;
const IMG_H = 800;

const ROUTE_TO_ROOM: Record<string, MemberRoomId> = {
  MemberHome: 'home',
  MemberSubscription: 'subscription',
  MemberDsiHoldings: 'dsi-holdings',
  MemberWithdrawals: 'withdrawals',
  MemberPayments: 'payments',
  MemberReferral: 'referral',
  MemberNotifications: 'notifications',
  MemberProfile: 'profile',
  MemberCard: 'profile',
};

type Props = {
  children: React.ReactNode;
};

/**
 * Calcule left/top pour un cover avec point focal (fx, fy) en fractions 0–1.
 * object-position: 25% 45% → fx=0.25, fy=0.45
 */
function coverFocal(
  screenW: number,
  screenH: number,
  imgW: number,
  imgH: number,
  fx: number,
  fy: number,
): {width: number; height: number; left: number; top: number} {
  const scale = Math.max(screenW / imgW, screenH / imgH);
  const w = imgW * scale;
  const h = imgH * scale;
  // Le point focal de l'image doit coincider avec le point focal de l'écran
  const left = screenW * fx - w * fx;
  const top = screenH * fy - h * fy;
  return {width: w, height: h, left, top};
}

export function MemberSpaceShell({children}: Props) {

  useEffect(() => {
    notificationsStore.refresh();
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') notificationsStore.refresh();
    });
    return () => sub.remove();
  }, []);

  const {colors, isDark} = useTheme();
  const navigation = useNavigation<Nav>();
  const {width: screenW, height: screenH} = useWindowDimensions();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const routeName = useNavigationState(state => {
    const route = state?.routes[state.index];
    return route?.name ?? 'MemberHome';
  });
  const activeRoom: MemberRoomId = ROUTE_TO_ROOM[routeName] ?? 'home';


  useEffect(() => {
    connectivityStore.start();
    const unsub = connectivityStore.onReconnected(() => {
      // rechargement arrière-plan stores visibles (pas de spinner plein écran)
      loadHomeDashboard();
    });
    return () => {
      unsub();
      // ne pas stop globalement : d'autres écrans peuvent s'appuyer dessus
    };
  }, []);

  const bgLayout = useMemo(
    () => coverFocal(screenW, screenH, IMG_W, IMG_H, 0.25, 0.45),
    [screenW, screenH],
  );

  const navigateRoom = useCallback(
    (room: MemberRoomId) => {
      // Paramètres : écran général de l'app (feature `settings`), pas une pièce de l'Espace membre.
      if (room === 'settings') {
        (navigation.getParent() as any)?.navigate('Settings', {from: 'MemberSpace'});
        return;
      }
      const map: Record<Exclude<MemberRoomId, 'settings'>, keyof MemberSpaceStackParamList> = {
        home: 'MemberHome',
        subscription: 'MemberSubscription',
        'dsi-holdings': 'MemberDsiHoldings',
        withdrawals: 'MemberWithdrawals',
        payments: 'MemberPayments',
        referral: 'MemberReferral',
        notifications: 'MemberNotifications',
        profile: 'MemberProfile',
      };
      const target = map[room];
      if (target === 'MemberHome') {
        navigation.navigate('MemberHome');
        return;
      }
      navigation.navigate(target);
    },
    [navigation],
  );

  return (
    <View style={styles.fill}>
      <Image
        source={BG}
        style={[
          styles.bg,
          {
            width: bgLayout.width,
            height: bgLayout.height,
            left: bgLayout.left,
            top: bgLayout.top,
          },
        ]}
        resizeMode="stretch"
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      {isDark ? (
        <View
          style={[styles.bgOverlay, {backgroundColor: colors.shellScrim}]}
          pointerEvents="none"
        />
      ) : null}

      <View style={styles.content} pointerEvents="box-none">
        <MemberHeader
          showMenu
          onOpenDrawer={() => setDrawerOpen(true)}
          onOpenNotifications={() => navigateRoom('notifications')}
          rightExtra={routeName === 'MemberProfile' ? <ProfileMenuButton /> : undefined}
        />
        <View style={[styles.fill, styles.view1]}>
          {children}
        </View>
        <ShellBanner topOffset={64} />
      </View>

      <MemberDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeRoom={activeRoom}
        onNavigateRoom={navigateRoom}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1},
  bg: {
    position: 'absolute',
    zIndex: 0,
  },
  bgOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 0,
  },
  content: {
    flex: 1,
    zIndex: 1,
  },
  view1: {backgroundColor: 'transparent'},
});
