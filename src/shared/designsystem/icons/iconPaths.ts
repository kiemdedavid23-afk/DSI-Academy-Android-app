/**
 * Icônes vectorielles (R-DS-6). Chemins repris du site :
 * src/shared/ui/Icons.jsx et src/houses/member-space/RoomIcons.jsx.
 * viewBox 24, trait 1,8, extrémités arrondies.
 * EyeIcon et EyeOffIcon (Font Awesome sur le site) redessinées dans le même style
 * [À CONFIRMER sur APK].
 */

export type IconShape =
  | {type: 'path'; d: string}
  | {type: 'circle'; cx: number; cy: number; r: number}
  | {
      type: 'rect';
      x: number;
      y: number;
      width: number;
      height: number;
      rx?: number;
    };

export const ICON_VIEWBOX = 24;
export const ICON_STROKE_WIDTH = 1.8;

export const iconShapes = {
  WarningIcon: [
    {type: 'path', d: 'M12 4 2.8 19.5h18.4L12 4Z'},
    {type: 'path', d: 'M12 10v4.5M12 17.2v.1'},
  ],
  RefreshIcon: [
    {type: 'path', d: 'M20 11a8 8 0 0 0-14.3-4.6L4 8.5'},
    {type: 'path', d: 'M4 4v4.5h4.5'},
    {type: 'path', d: 'M4 13a8 8 0 0 0 14.3 4.6L20 15.5'},
    {type: 'path', d: 'M20 20v-4.5h-4.5'},
  ],
  XIcon: [{type: 'path', d: 'M6 6l12 12M18 6L6 18'}],
  ChevronLeftIcon: [{type: 'path', d: 'M14.5 6l-6 6 6 6'}],
  ChevronRightIcon: [{type: 'path', d: 'M9.5 6l6 6-6 6'}],
  /** Flèche droite — ArrowRightIcon (site) */
  ArrowRightIcon: [{type: 'path', d: 'M5 12h14M13.5 6.5 19 12l-5.5 5.5'}],
  ChevronDownIcon: [{type: 'path', d: 'M6 9.5l6 6 6-6'}],
  CheckIcon: [{type: 'path', d: 'M5 12.5l4.5 4.5L19 7.5'}],
  SearchIcon: [
    {type: 'circle', cx: 11, cy: 11, r: 6.5},
    {type: 'path', d: 'M16 16l4.5 4.5'},
  ],
  UserIcon: [
    {type: 'circle', cx: 12, cy: 8, r: 3.5},
    {type: 'path', d: 'M5 19.5c0-3.6 3.1-6 7-6s7 2.4 7 6'},
  ],
  BellIcon: [
    {type: 'path', d: 'M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15L6 16.5z'},
    {type: 'path', d: 'M10 20.5a2 2 0 0 0 4 0'},
  ],
  EyeIcon: [
    {
      type: 'path',
      d: 'M2.5 12s3.6-6.5 9.5-6.5S21.5 12 21.5 12s-3.6 6.5-9.5 6.5S2.5 12 2.5 12Z',
    },
    {type: 'circle', cx: 12, cy: 12, r: 3},
  ],
  EyeOffIcon: [
    {
      type: 'path',
      d: 'M2.5 12s3.6-6.5 9.5-6.5S21.5 12 21.5 12s-3.6 6.5-9.5 6.5S2.5 12 2.5 12Z',
    },
    {type: 'circle', cx: 12, cy: 12, r: 3},
    {type: 'path', d: 'M4.5 4.5l15 15'},
  ],
  /** Accueil / tableau de bord — RoomIcons.home */
  HomeIcon: [
    {type: 'rect', x: 3.5, y: 3.5, width: 17, height: 17, rx: 3},
    {type: 'path', d: 'M8 16v-4M12 16V8M16 16v-6'},
  ],
  /** DSI / holdings — RoomIcons dsi-holdings */
  DsiIcon: [
    {type: 'circle', cx: 12, cy: 12, r: 8.5},
    {type: 'circle', cx: 12, cy: 12, r: 5},
    {type: 'path', d: 'M12 9.5v5'},
  ],
  /** Abonnement — RoomIcons.subscription */
  SubscriptionIcon: [
    {type: 'rect', x: 3, y: 5.5, width: 18, height: 13, rx: 2.5},
    {type: 'path', d: 'M3 10h18M7 15h3'},
  ],
  /** Retraits — RoomIcons.withdrawals */
  WithdrawalsIcon: [
    {type: 'path', d: 'M12 15V4M8 8l4-4 4 4'},
    {type: 'path', d: 'M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3'},
  ],
  /** Paiements — RoomIcons.payments */
  PaymentsIcon: [
    {
      type: 'path',
      d: 'M6 3.5h12v17l-2.5-1.7-2 1.7-1.5-1.7-1.5 1.7-2-1.7L6 20.5v-17Z',
    },
    {type: 'path', d: 'M9 8.5h6M9 12h6'},
  ],
  /** Parrainage — RoomIcons.referral */
  ReferralIcon: [
    {type: 'circle', cx: 9.5, cy: 8, r: 3.5},
    {type: 'path', d: 'M3 20c0-3.4 2.9-5.5 6.5-5.5 1.3 0 2.5.3 3.5.9'},
    {type: 'path', d: 'M18 14v6M15 17h6'},
  ],
  /** Paramètres — RoomIcons.settings */
  SettingsIcon: [
    {type: 'path', d: 'M4 7h9M17 7h3M4 17h3M11 17h9'},
    {type: 'circle', cx: 15, cy: 7, r: 2},
    {type: 'circle', cx: 9, cy: 17, r: 2},
  ],
  /** Thème sombre — RoomIcons.MoonIcon */
  MoonIcon: [
    {type: 'path', d: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z'},
  ],
  /** Thème clair — RoomIcons.SunIcon */
  SunIcon: [
    {type: 'circle', cx: 12, cy: 12, r: 4},
    {type: 'path', d: 'M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4'},
  ],
  /** Déconnexion — RoomIcons.LogoutIcon */
  LogoutIcon: [
    {type: 'path', d: 'M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10'},
    {type: 'path', d: 'M15 8l4 4-4 4M19 12H9.5'},
  ],
  /** Copier — Icons CopyIcon (site) */
  CopyIcon: [
    {type: 'path', d: 'M8 8V6.5A1.5 1.5 0 0 1 9.5 5h8A1.5 1.5 0 0 1 19 6.5v8a1.5 1.5 0 0 1-1.5 1.5H16'},
    {type: 'path', d: 'M14.5 9H6.5A1.5 1.5 0 0 0 5 10.5v8A1.5 1.5 0 0 0 6.5 20h8a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 14.5 9z'},
  ],
  /** Partager — Icons ShareIcon (site) */
  ShareIcon: [
    {type: 'circle', cx: 18, cy: 5, r: 2.5},
    {type: 'circle', cx: 6, cy: 12, r: 2.5},
    {type: 'circle', cx: 18, cy: 19, r: 2.5},
    {type: 'path', d: 'M8.2 13.3l7.5 4.3M15.7 6.4l-7.5 4.3'},
  ],
  CloseIcon: [
    {type: 'path', d: 'M6 6l12 12M18 6L6 18'},
  ],
  GiftIcon: [
    {type: 'path', d: 'M12 8v13M5 12h14'},
    {type: 'path', d: 'M5 12v9h14v-9'},
    {type: 'path', d: 'M12 8c-2-4-6-3-6 0 0 2 3 3 6 3'},
    {type: 'path', d: 'M12 8c2-4 6-3 6 0 0 2-3 3-6 3'},
  ],
  BagIcon: [
    {type: 'path', d: 'M6 9h12l-1 11H7L6 9z'},
    {type: 'path', d: 'M9 9V7a3 3 0 0 1 6 0v2'},
  ],
  StoreIcon: [
    {type: 'path', d: 'M3 10l2-5h14l2 5'},
    {type: 'path', d: 'M4 10v9h16v-9'},
    {type: 'path', d: 'M10 19v-5h4v5'},
  ],
  ShieldIcon: [
    {type: 'path', d: 'M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3z'},
  ],
  HelpIcon: [
    {type: 'path', d: 'M12 18h.01'},
    {type: 'path', d: 'M9.1 9a3 3 0 1 1 4.4 2.7c-.7.4-1.5 1-1.5 2.3'},
    {type: 'path', d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'},
  ],
  BookIcon: [
    {type: 'path', d: 'M4.5 5.5c0-1.1.9-2 2-2H19v15H6.5a2 2 0 0 0-2 2v-15z'},
    {type: 'path', d: 'M8.5 7.5h6'},
  ],
  VideoIcon: [
    {type: 'rect', x: 3, y: 6, width: 13, height: 12, rx: 2.5},
    {type: 'path', d: 'M16 10.5l5-3v9l-5-3'},
  ],
  GraduationIcon: [
    {type: 'path', d: 'M2.5 9.5L12 5l9.5 4.5L12 14 2.5 9.5z'},
    {type: 'path', d: 'M6.5 11.8V16c0 1.2 2.5 2.5 5.5 2.5s5.5-1.3 5.5-2.5v-4.2'},
    {type: 'path', d: 'M21.5 9.5v5'},
  ],
  HeadphonesIcon: [
    {type: 'path', d: 'M4.5 14v-2a7.5 7.5 0 0 1 15 0v2'},
    {type: 'rect', x: 3.5, y: 14, width: 4, height: 6, rx: 1.5},
    {type: 'rect', x: 16.5, y: 14, width: 4, height: 6, rx: 1.5},
  ],
  PlayIcon: [{type: 'path', d: 'M8 5.5v13l10.5-6.5z'}],
  /** Favori — BookmarkIcon (site) */
  BookmarkIcon: [{type: 'path', d: 'M7 4.5h10a1 1 0 0 1 1 1V20l-6-4-6 4V5.5a1 1 0 0 1 1-1z'}],
  /** Plus (ajouter à la liste) — PlusIcon (site) */
  PlusIcon: [{type: 'path', d: 'M12 5v14M5 12h14'}],

  /** Téléphone — appel (en-tête d'une discussion ; tracé Feather, même style 24 / trait 1,8) */
  PhoneIcon: [
    {
      type: 'path',
      d: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z',
    },
  ],

  /** Plus d'actions (trois points verticaux) — menu d'une fiche */
  MoreIcon: [{type: 'path', d: 'M12 5.5v.01M12 12v.01M12 18.5v.01'}],

  /** Menu (trois barres) — MenuIcon (site : Communauté) */
  MenuIcon: [{type: 'path', d: 'M4 7h16M4 12h16M4 17h10'}],
  /** Activité (pouls) — fil d'activité de la Communauté */
  ActivityIcon: [{type: 'path', d: 'M3 12h4l3-8 4 16 3-8h4'}],
  /** Discussions (bulle de message) — menu de la Communauté */
  ChatIcon: [{type: 'path', d: 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z'}],
  /** Espaces (quatre tuiles) — menu de la Communauté */
  SpacesIcon: [
    {type: 'rect', x: 3, y: 3, width: 7.5, height: 7.5, rx: 2},
    {type: 'rect', x: 13.5, y: 3, width: 7.5, height: 7.5, rx: 2},
    {type: 'rect', x: 3, y: 13.5, width: 7.5, height: 7.5, rx: 2},
    {type: 'rect', x: 13.5, y: 13.5, width: 7.5, height: 7.5, rx: 2},
  ],
  /** Paramètres généraux (engrenage) */
  GearIcon: [
    {
      type: 'path',
      d: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z',
    },
    {type: 'circle', cx: 12, cy: 12, r: 3},
  ],

} as const satisfies Record<string, readonly IconShape[]>;

export type IconName = keyof typeof iconShapes;

export const ICON_NAMES = Object.keys(iconShapes) as IconName[];
