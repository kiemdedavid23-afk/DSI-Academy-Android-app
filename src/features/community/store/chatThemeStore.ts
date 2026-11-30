/**
 * Réglages d'affichage des discussions (taille du texte, arrondi des bulles, thème).
 * Stockés sur l'appareil seulement : aucune requête Worker.
 */

import {useEffect, useMemo, useSyncExternalStore} from 'react';
import {storageGet, storageSet} from '@core/storage';
import {chatThemeById, CHAT_THEMES, DEFAULT_CHAT_THEME_ID, type ChatThemeDef} from '../chatTheme/chatThemes';

const STORAGE_KEY = 'dsi_chat_theme';

export const TEXT_SIZE_MIN = 12;
export const TEXT_SIZE_MAX = 20;
export const RADIUS_MIN = 0;
export const RADIUS_MAX = 20;

export type ChatThemeSettings = {
  themeId: string;
  textSize: number;
  radius: number;
};

const DEFAULTS: ChatThemeSettings = {themeId: DEFAULT_CHAT_THEME_ID, textSize: 15, radius: 16};

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback;
}

function sanitize(raw: unknown): ChatThemeSettings {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const known = CHAT_THEMES.some(x => x.id === input.themeId);
  return {
    themeId: known ? (input.themeId as string) : DEFAULTS.themeId,
    textSize: clamp(input.textSize, TEXT_SIZE_MIN, TEXT_SIZE_MAX, DEFAULTS.textSize),
    radius: clamp(input.radius, RADIUS_MIN, RADIUS_MAX, DEFAULTS.radius),
  };
}

let current: ChatThemeSettings = DEFAULTS;
let hydrated = false;
let hydrating: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach(l => l());
}

export const chatThemeStore = {
  get: (): ChatThemeSettings => current,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  /** Lit le stockage une seule fois ; une modification faite avant la fin de la lecture est conservée. */
  hydrate(): Promise<void> {
    if (hydrated) {
      return Promise.resolve();
    }
    if (!hydrating) {
      hydrating = storageGet<unknown>(STORAGE_KEY, null).then(stored => {
        if (!hydrated) {
          current = sanitize(stored);
          hydrated = true;
          emit();
        }
      });
    }
    return hydrating;
  },
  async set(partial: Partial<ChatThemeSettings>): Promise<void> {
    hydrated = true;
    current = sanitize({...current, ...partial});
    emit();
    await storageSet(STORAGE_KEY, current);
  },
  async reset(): Promise<void> {
    await this.set(DEFAULTS);
  },
};

export type UseChatTheme = ChatThemeSettings & {theme: ChatThemeDef};

export function useChatTheme(): UseChatTheme {
  const s = useSyncExternalStore(chatThemeStore.subscribe, chatThemeStore.get, chatThemeStore.get);
  useEffect(() => {
    void chatThemeStore.hydrate();
  }, []);
  return useMemo(() => ({...s, theme: chatThemeById(s.themeId)}), [s]);
}
