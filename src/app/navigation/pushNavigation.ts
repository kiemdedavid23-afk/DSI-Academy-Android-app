/**
 * Ouvre le bon écran quand le membre touche une notification (lot C3).
 * La cible attend si l'app n'est pas prête (lancement à froid, pas encore
 * connecté) et se périme après 2 min. Aucun appel réseau.
 */

import {readInitialOpenedPush, watchOpenedPush, type OpenedPush} from '@core/platform/pushOpened';
import {sessionStore} from '@core/session';
import {conversationsStore} from '@features/community/store/conversationsStore';
import {navigationRef} from './navigationRef';
import {resolvePushRoute, type KnownConversation, type PushRoute} from './pushRoute';

export const PENDING_TTL_MS = 2 * 60 * 1000;

let pending: {route: PushRoute; at: number} | null = null;
let lastKey: string | null = null;
let stopStart: (() => void) | null = null;

function known(id: string): KnownConversation | null {
  const c = conversationsStore.getState().data?.find(x => x.id === id);
  if (!c) {
    return null;
  }
  // « official » n'a pas d'écran de discussion propre : il s'ouvre comme une discussion directe.
  return {title: c.title, type: c.type === 'official' ? 'direct' : c.type};
}

function alreadyThere(route: PushRoute): boolean {
  const current = navigationRef.getCurrentRoute();
  if (!current) {
    return false;
  }
  if (route.screen === 'Chat') {
    return current.name === 'Chat' && (current.params as {id?: string} | undefined)?.id === route.id;
  }
  return current.name === route.screen;
}

/** Va sur la cible en attente si l'app est prête. Renvoie vrai si la cible est traitée. */
export function tryConsume(): boolean {
  if (!pending) {
    return false;
  }
  if (Date.now() - pending.at > PENDING_TTL_MS) {
    pending = null;
    return false;
  }
  if (
    !sessionStore.hasSession() ||
    !navigationRef.isReady() ||
    !navigationRef.getRootState()?.routeNames?.includes('Community')
  ) {
    return false;
  }
  const route = pending.route;
  pending = null;
  if (alreadyThere(route)) {
    return true;
  }
  if (route.screen === 'Chat') {
    navigationRef.navigate('Community', {
      screen: 'Chat',
      params: {id: route.id, title: route.title, type: route.type},
      initial: false,
    });
  } else {
    navigationRef.navigate('Community', {screen: route.screen, initial: false});
  }
  return true;
}

export function handleOpenedPush(opened: OpenedPush): void {
  const key = JSON.stringify([opened.channelId, opened.title, opened.data]);
  if (key === lastKey) {
    return; // même notification livrée par deux sources
  }
  lastKey = key;
  const route = resolvePushRoute(opened, known);
  if (!route) {
    return;
  }
  pending = {route, at: Date.now()};
  tryConsume();
}

/** Branche les sources et les moments où la cible peut être traitée. Idempotent. */
export function startPushNavigation(): () => void {
  if (stopStart) {
    return stopStart;
  }
  void readInitialOpenedPush().then(initial => {
    if (initial) {
      handleOpenedPush(initial);
    }
  });
  const stopWatch = watchOpenedPush(handleOpenedPush);
  const stopState = navigationRef.addListener('state', () => {
    tryConsume();
  });
  const stopSession = sessionStore.subscribe(() => {
    tryConsume();
  });
  stopStart = () => {
    stopWatch();
    stopState();
    stopSession();
    pending = null;
    stopStart = null;
  };
  return stopStart;
}

/** Tests uniquement. */
export function resetPushNavigationForTests(): void {
  stopStart?.();
  pending = null;
  lastKey = null;
}
