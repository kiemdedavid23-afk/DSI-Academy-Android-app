/**
 * Types et constantes Communauté pour les écrans et composants.
 * Re-export : un écran n'importe jamais @core/api (R-LAY-6).
 */
export type {CommunityPeer} from '@core/api/endpoints/community/common.types';
export type {
  ChatMessage,
  ConversationSummary,
} from '@core/api/endpoints/community/conversations.types';
export type {CommunityProfile} from '@core/api/endpoints/community/me.types';
export type {CommunityNotification} from '@core/api/endpoints/community/notifications.types';
export type {
  CommunitySettings,
  PrefsKey,
  PrivacyKey,
} from '@core/api/endpoints/community/settings.types';
export {
  PREFS_KEYS,
  PRIVACY_KEYS,
} from '@core/api/endpoints/community/settings.types';
export type {SpaceSummary} from '@core/api/endpoints/community/spaces.types';
export type {SupportMessage} from '@core/api/endpoints/community/support.types';
