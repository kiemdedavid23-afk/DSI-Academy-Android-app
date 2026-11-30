import notifee from '@notifee/react-native';
import {openSystemNotificationSettings} from '@core/platform/notificationPermission';
import communityEn from '@shared/i18n/locales/community.en.json';
import communityFr from '@shared/i18n/locales/community.fr.json';
import {pushStatusView} from '../src/features/community/components/PushStatusCard';

const n = notifee as jest.Mocked<typeof notifee>;

describe('carte « Notifications de cet appareil »', () => {
  it('pas encore lue : rien d\'affiché', () => {
    expect(pushStatusView(null)).toBeNull();
  });
  it('accordée : message « activées », aucun bouton, aucun interrupteur', () => {
    expect(pushStatusView('granted')).toEqual({textKey: 'communityApp.settings.pushOn', showButton: false});
  });
  it.each(['denied', 'undetermined'] as const)('%s : message « désactivées » et bouton vers les réglages d\'Android', p => {
    expect(pushStatusView(p)).toEqual({textKey: 'communityApp.settings.pushOff', showButton: true});
  });
  it('les 4 libellés existent en français et en anglais', () => {
    for (const k of ['pushTitle', 'pushOn', 'pushOff', 'pushOpen'] as const) {
      expect(communityFr.communityApp.settings[k]).toBeTruthy();
      expect(communityEn.communityApp.settings[k]).toBeTruthy();
    }
  });
  it('ouvre les réglages de notification d\'Android, sans lever en cas d\'échec', async () => {
    await openSystemNotificationSettings();
    expect(n.openNotificationSettings).toHaveBeenCalledTimes(1);
    n.openNotificationSettings.mockRejectedValueOnce(new Error('x'));
    await expect(openSystemNotificationSettings()).resolves.toBeUndefined();
  });
});
