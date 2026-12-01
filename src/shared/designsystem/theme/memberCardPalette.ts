/**
 * Couleurs fixes de la carte membre et du bouton Télécharger.
 * Elles ne suivent pas le thème sombre : la carte doit être identique à l'écran,
 * à l'impression et dans les fichiers exportés (PDF, PNG).
 */
export const memberCardPalette = {
  white: '#FFFFFF',
  navy: '#0B2A5B',
  gold: '#C9A227',
  paper: '#FBFAF4',
  paperBorder: '#D9D4C0',
  ink: '#0F172A',
  muted: '#64748B',
  activeBg: '#DCFCE7',
  activeText: '#166534',
  inactiveBg: '#E2E8F0',
  inactiveText: '#475569',
  chipText: '#1F2937',
  formatPdf: '#E5484D',
  formatPng: '#16A34A',
} as const;
