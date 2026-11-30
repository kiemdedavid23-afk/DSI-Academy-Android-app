/**
 * Thèmes de discussion : dégradés et motifs dessinés par le code, aucune image.
 * Chaque thème fixe le fond, les bulles et la couleur d'accent ; il ne dépend pas
 * du mode clair/sombre de l'app (le fond d'une discussion est le même dans les deux).
 */

export type ChatPattern = 'dots' | 'rings' | 'diamonds' | 'stars' | 'waves' | 'none';

export type ChatThemeDef = {
  id: string;
  /** Dégradé du fond, du haut gauche vers le bas droite (2 ou 3 couleurs). */
  bg: string[];
  pattern: ChatPattern;
  patternColor: string;
  patternOpacity: number;
  /** Bulle envoyée. */
  out: string;
  outText: string;
  /** Bulle reçue. */
  inBg: string;
  inText: string;
  /** Auteur dans un groupe, contours de sélection. */
  accent: string;
};

export const CHAT_THEMES: ChatThemeDef[] = [
  {id: 'dsi', bg: ['#0a1c45', '#13357a', '#0a1c45'], pattern: 'stars', patternColor: '#D4AF37', patternOpacity: 0.16, out: '#1d4ed8', outText: '#F8FAFF', inBg: '#FFFFFF', inText: '#0F172A', accent: '#8A6D12'},
  {id: 'sky', bg: ['#bfd7f5', '#d9e8fb'], pattern: 'dots', patternColor: '#FFFFFF', patternOpacity: 0.45, out: '#2f8de4', outText: '#FFFFFF', inBg: '#FFFFFF', inText: '#0F172A', accent: '#C2447E'},
  {id: 'ocean', bg: ['#2b86c5', '#34c6c8', '#8fe3c4'], pattern: 'waves', patternColor: '#FFFFFF', patternOpacity: 0.28, out: '#0f5f9c', outText: '#FFFFFF', inBg: '#F4FBFF', inText: '#0B2A3F', accent: '#0f5f9c'},
  {id: 'forest', bg: ['#76b88a', '#b9d98a', '#e6e9a6'], pattern: 'rings', patternColor: '#2f6b3e', patternOpacity: 0.2, out: '#e3f7d4', outText: '#16361f', inBg: '#FFFFFF', inText: '#16361f', accent: '#2f7a46'},
  {id: 'sunset', bg: ['#f19a54', '#f2c35c', '#e98fa3'], pattern: 'diamonds', patternColor: '#FFFFFF', patternOpacity: 0.3, out: '#fff3c9', outText: '#4a2a05', inBg: '#FFFFFF', inText: '#3b1f08', accent: '#c2561d'},
  {id: 'violet', bg: ['#a58bf0', '#e49bd8', '#9ad8e8'], pattern: 'stars', patternColor: '#FFFFFF', patternOpacity: 0.3, out: '#fbe4f3', outText: '#3a1250', inBg: '#FFFFFF', inText: '#2a1140', accent: '#7c3aed'},
  {id: 'rose', bg: ['#f4a6c6', '#e9a0d2', '#c9a3f0'], pattern: 'dots', patternColor: '#FFFFFF', patternOpacity: 0.4, out: '#fde7f1', outText: '#4a1030', inBg: '#FFFFFF', inText: '#3d0f28', accent: '#be185d'},
  {id: 'mint', bg: ['#9be3d0', '#c8f0d8', '#e9f8d4'], pattern: 'rings', patternColor: '#1f8f73', patternOpacity: 0.18, out: '#1fb59a', outText: '#FFFFFF', inBg: '#FFFFFF', inText: '#0c3b31', accent: '#0f766e'},
  {id: 'gold', bg: ['#1b1405', '#3a2a08', '#1b1405'], pattern: 'diamonds', patternColor: '#D4AF37', patternOpacity: 0.2, out: '#D4AF37', outText: '#1b1405', inBg: '#2a2008', inText: '#F5E9C0', accent: '#D4AF37'},
  {id: 'night', bg: ['#0b1220', '#16213a', '#0b1220'], pattern: 'dots', patternColor: '#FFFFFF', patternOpacity: 0.12, out: '#2563eb', outText: '#FFFFFF', inBg: '#1e293b', inText: '#E2E8F0', accent: '#93c5fd'},
];

export const DEFAULT_CHAT_THEME_ID = 'dsi';

export function chatThemeById(id: string): ChatThemeDef {
  return CHAT_THEMES.find(x => x.id === id) ?? CHAT_THEMES[0];
}
