import {classifyPush} from '@core/platform/pushKind';
import {openedFromNotifee, openedFromRemote} from '@core/platform/pushOpened';
import {resolvePushRoute} from '../src/app/navigation/pushRoute';

const opened = (channelId: string | null, data: Record<string, string>, title = 'Awa') => ({
  channelId,
  title,
  data,
});

describe('table de routage : les 9 types du contrat', () => {
  it('1. message_created → Discussion (type du push, titre du push si inconnue)', () => {
    const o = opened('messages', {conversationId: 'cv_1', messageId: 'm1', senderId: 'u2', conversationType: 'group'});
    expect(resolvePushRoute(o)).toEqual({screen: 'Chat', id: 'cv_1', title: 'Awa', type: 'group'});
  });
  it('1 bis. discussion déjà connue : titre et type de la liste', () => {
    const o = opened('messages', {conversationId: 'cv_1', conversationType: 'direct'});
    const r = resolvePushRoute(o, () => ({title: 'Équipe DSI', type: 'group'}));
    expect(r).toEqual({screen: 'Chat', id: 'cv_1', title: 'Équipe DSI', type: 'group'});
  });
  it('1 ter. sans identifiant → liste des discussions ; type invalide → direct', () => {
    expect(resolvePushRoute(opened('messages', {conversationType: 'direct'}))).toEqual({screen: 'Chats'});
    const r = resolvePushRoute(opened('messages', {conversationId: 'c', conversationType: 'zzz'}));
    expect(r).toMatchObject({screen: 'Chat', type: 'direct'});
  });
  it('2. support_message_created → Support', () => {
    expect(resolvePushRoute(opened('support', {conversationId: 'cv_s', messageId: 'm'}))).toEqual({screen: 'Support'});
  });
  it('3. contact_requested → Contacts', () => {
    expect(resolvePushRoute(opened('contacts', {relationId: 'r1'}))).toEqual({screen: 'Contacts'});
  });
  it('4. contact_accepted → Contacts', () => {
    expect(resolvePushRoute(opened('contacts', {relationId: 'r2'}))).toEqual({screen: 'Contacts'});
  });
  it('5. call_missed → Accueil Communauté', () => {
    expect(resolvePushRoute(opened('calls_missed', {callId: 'c1', mode: 'audio', raison: 'NO_ANSWER'}))).toEqual({screen: 'Home'});
  });
  it('6. call_unanswered → Accueil Communauté', () => {
    expect(resolvePushRoute(opened('calls_missed', {callId: 'c1'}))).toEqual({screen: 'Home'});
  });
  it('7. call_monthly_quota_exhausted → Accueil Communauté', () => {
    expect(resolvePushRoute(opened('quota', {periode: '2026-11', quotaSecondes: '600', secondesRestantes: '0'}))).toEqual({screen: 'Home'});
  });
  it('8. call_incoming (famille A) → aucun écran (Partie D)', () => {
    expect(resolvePushRoute(opened(null, {dsi_type: 'call_incoming', callId: 'c1', mode: 'audio'}))).toBeNull();
  });
  it('9. call_cancelled (famille A) → aucun écran (Partie D)', () => {
    expect(resolvePushRoute(opened(null, {dsi_type: 'call_cancelled', callId: 'c1', raison: 'x'}))).toBeNull();
  });
  it('inconnu → aucun écran', () => {
    expect(resolvePushRoute(opened(null, {}))).toBeNull();
  });
});

describe('type déduit des clés quand le canal manque', () => {
  it.each([
    [{conversationType: 'direct', conversationId: 'a'}, 'message'],
    [{conversationId: 'a', messageId: 'm'}, 'support'],
    [{relationId: 'r'}, 'contact'],
    [{periode: 'p'}, 'quota'],
    [{callId: 'c', raison: 'x'}, 'call_missed'],
    [{callId: 'c'}, 'call_unanswered'],
    [{}, 'unknown'],
  ])('%j → %s', (data, kind) => {
    expect(classifyPush({channelId: null, data: data as Record<string, string>})).toBe(kind);
  });
});

describe('forme unique des notifications touchées', () => {
  it('Firebase (app fermée ou arrière-plan)', () => {
    expect(
      openedFromRemote({
        notification: {title: 'Awa', android: {channelId: 'messages'}},
        data: {conversationId: 'cv_1', n: {x: 1}},
      }),
    ).toEqual({channelId: 'messages', title: 'Awa', data: {conversationId: 'cv_1'}});
  });
  it('Notifee (premier plan) : nombres convertis en texte', () => {
    expect(
      openedFromNotifee({title: 'Awa', android: {channelId: 'quota'}, data: {quotaSecondes: 600}}),
    ).toEqual({channelId: 'quota', title: 'Awa', data: {quotaSecondes: '600'}});
  });
});
