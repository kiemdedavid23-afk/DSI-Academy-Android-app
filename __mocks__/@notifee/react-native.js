/** Mock Notifee pour Jest (aucun module natif). */
module.exports = {
  __esModule: true,
  default: {
    createChannel: jest.fn(async id => id),
    displayNotification: jest.fn(async () => 'notification-id'),
    getNotificationSettings: jest.fn(async () => ({authorizationStatus: 1})),
    requestPermission: jest.fn(async () => ({authorizationStatus: 1})),
    getInitialNotification: jest.fn(async () => null),
    onForegroundEvent: jest.fn(() => jest.fn()),
    onBackgroundEvent: jest.fn(),
    openNotificationSettings: jest.fn(async () => undefined),
  },
  AndroidImportance: {DEFAULT: 3, HIGH: 4},
  AuthorizationStatus: {NOT_DETERMINED: -1, DENIED: 0, AUTHORIZED: 1, PROVISIONAL: 2},
  EventType: {PRESS: 1, DISMISSED: 0},
};
