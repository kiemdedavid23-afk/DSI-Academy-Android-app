import type {
  RealtimeClient,
  RealtimeEvent,
  RealtimeListener,
  RealtimeStatus,
  RealtimeStopReason,
} from '@core/network';
import {
  createRealtimeStore,
  LIST_RELOAD_MIN_INTERVAL_MS,
  NOTIFICATIONS_RELOAD_MIN_INTERVAL_MS,
  SEEN_EVENTS_MAX,
  type CallEvent,
  type RealtimePorts,
} from '../src/features/community/store/realtimeStore';

jest.mock('@core/network', () => ({
  isRateLimited: jest.fn(() => false),
  createRealtimeClient: jest.fn(() => ({
    start: jest.fn(),
    stop: jest.fn(),
    getStatus: jest.fn(() => 'idle'),
    subscribe: jest.fn(() => jest.fn()),
  })),
  probeRealtimeAccess: jest.fn(),
  REALTIME_PATH: '/api/community/ws',
}));
jest.mock('@core/session', () => ({
  sessionStore: {
    getAccessProof: jest.fn(() => 'proof.sig'),
    hasSession: jest.fn(() => true),
    getSession: jest.fn(() => ({subscriptionActive: true})),
    subscribe: jest.fn(() => jest.fn()),
    onSessionCleared: jest.fn(),
    expireSession: jest.fn(),
  },
}));
jest.mock('@core/config/serviceRegistry', () => ({
  resolveRealtimeUrl: jest.fn(() => 'wss://community.example.invalid/api/community/ws'),
}));
jest.mock('@core/api/endpoints/community/conversations.api', () => ({
  MESSAGE_MAX_LENGTH: 4000,
  listConversations: jest.fn(),
  fetchMessages: jest.fn(),
  sendMessage: jest.fn(),
}));
jest.mock('@core/api/endpoints/community/support.api', () => ({
  SUPPORT_MESSAGE_MAX_LENGTH: 4000,
  SUPPORT_MESSAGE_ID_MAX_LENGTH: 64,
  openSupport: jest.fn(),
  fetchSupportMessages: jest.fn(),
  sendSupportMessage: jest.fn(),
}));
jest.mock('@core/api/endpoints/community/me.api', () => ({fetchCommunityMe: jest.fn()}));

/** Faux client : on déclenche à la main statuts, ouvertures et événements. */
function fakeClient() {
  let listener: RealtimeListener = {};
  const client: RealtimeClient & {start: jest.Mock; stop: jest.Mock} = {
    start: jest.fn(),
    stop: jest.fn(),
    getStatus: () => 'idle',
    subscribe: l => {
      listener = l;
      return () => undefined;
    },
  };
  return {
    client,
    status: (s: RealtimeStatus, r?: RealtimeStopReason) => listener.onStatus?.(s, r),
    open: () => listener.onOpen?.({v: 1, memberId: 'DSI-0001', serverTime: 0, expiresAt: 1}),
    event: (e: RealtimeEvent) => listener.onEvent?.(e),
  };
}

const rawMessage = (id: string, createdAt = 100) => ({
  id,
  authorId: 'DSI-0002',
  author: null,
  type: 'text',
  body: `texte ${id}`,
  createdAt,
});

const msgEvent = (id: string, conversationId = 'cv_1', createdAt = 100): RealtimeEvent => ({
  type: 'message.created',
  id,
  at: createdAt,
  data: {conversationId, message: rawMessage(id, createdAt)},
});

function setup(over: Partial<RealtimePorts['lifecycle']> = {}, now = () => 1_000_000) {
  const f = fakeClient();
  let foreground = true;
  let proof = true;
  const fg: Array<() => void> = [];
  const sess: Array<() => void> = [];
  const ports = {
    chat: {receive: jest.fn(() => true), catchUp: jest.fn(async () => undefined)},
    support: {receive: jest.fn(() => true), catchUp: jest.fn(async () => undefined)},
    conversations: {applyIncoming: jest.fn(() => true), reload: jest.fn()},
    notifications: {
      reload: jest.fn(async () => undefined),
      markConversationRead: jest.fn(async () => undefined),
      markSupportRead: jest.fn(async () => undefined),
    },
    lifecycle: {
      isForeground: () => foreground,
      hasProof: () => proof,
      onForegroundChange: (l: () => void) => {
        fg.push(l);
        return () => {
          fg.splice(fg.indexOf(l), 1);
        };
      },
      onSessionChange: (l: () => void) => {
        sess.push(l);
        return () => {
          sess.splice(sess.indexOf(l), 1);
        };
      },
      ...over,
    },
    now,
  };
  const store = createRealtimeStore(f.client, ports);
  return {
    ...f,
    ports,
    store,
    setForeground: (v: boolean) => {
      foreground = v;
      fg.forEach(l => l());
    },
    setProof: (v: boolean) => {
      proof = v;
      sess.forEach(l => l());
    },
  };
}

describe('realtimeStore : état', () => {
  it('reflète le statut du client', () => {
    const h = setup();
    expect(h.store.getState()).toEqual({status: 'idle', stopReason: null, connected: false});
    h.status('open');
    expect(h.store.getState().connected).toBe(true);
    h.status('waiting');
    expect(h.store.getState().connected).toBe(false);
    h.status('stopped', 'forbidden');
    expect(h.store.getState()).toEqual({status: 'stopped', stopReason: 'forbidden', connected: false});
    h.status('open');
    expect(h.store.getState().stopReason).toBeNull();
  });
});

describe('realtimeStore : événements de messages', () => {
  it('message.created : rangé dans la discussion et dans la liste', () => {
    const h = setup();
    h.event(msgEvent('m1'));
    expect(h.ports.chat.receive).toHaveBeenCalledTimes(1);
    const [cid, message] = (h.ports.chat.receive.mock.calls[0] as unknown) as [string, {id: string; body: string}];
    expect(cid).toBe('cv_1');
    expect(message.id).toBe('m1');
    expect(message.body).toBe('texte m1');
    expect(h.ports.conversations.applyIncoming).toHaveBeenCalledTimes(1);
    expect(h.ports.conversations.reload).not.toHaveBeenCalled();
  });

  it('conversation inconnue de la liste : la liste est relue', () => {
    const h = setup();
    h.ports.conversations.applyIncoming.mockReturnValue(false);
    h.event(msgEvent('m1'));
    expect(h.ports.conversations.reload).toHaveBeenCalledTimes(1);
  });

  it('relectures de liste espacées d\'au moins 5 s', () => {
    let t = 1_000_000;
    const h = setup({}, () => t);
    h.ports.conversations.applyIncoming.mockReturnValue(false);
    h.event(msgEvent('m1'));
    t += LIST_RELOAD_MIN_INTERVAL_MS - 1;
    h.event(msgEvent('m2'));
    expect(h.ports.conversations.reload).toHaveBeenCalledTimes(1);
    t += 1;
    h.event(msgEvent('m3'));
    expect(h.ports.conversations.reload).toHaveBeenCalledTimes(2);
  });

  it('le même événement reçu deux fois n\'est traité qu\'une fois', () => {
    const h = setup();
    h.event(msgEvent('m1'));
    h.event(msgEvent('m1'));
    expect(h.ports.chat.receive).toHaveBeenCalledTimes(1);
  });

  it('mémoire de dédoublonnage bornée', () => {
    const h = setup();
    h.event(msgEvent('premier'));
    for (let i = 0; i < SEEN_EVENTS_MAX; i += 1) {
      h.event(msgEvent(`m${i}`));
    }
    h.event(msgEvent('premier')); // oublié : retraité (sans danger, la fusion dédoublonne)
    expect(h.ports.chat.receive).toHaveBeenCalledTimes(SEEN_EVENTS_MAX + 2);
  });

  it('message mal formé : ignoré', () => {
    const h = setup();
    h.event({type: 'message.created', id: 'x', at: 1, data: {conversationId: 'cv_1'}});
    h.event({type: 'message.created', id: 'y', at: 1, data: {message: rawMessage('y')}});
    h.event({type: 'message.created', id: 'z', at: 1, data: {conversationId: 'cv_1', message: {id: 'z'}}});
    expect(h.ports.chat.receive).not.toHaveBeenCalled();
    expect(h.ports.conversations.applyIncoming).not.toHaveBeenCalled();
  });

  it('support.message : rangé dans le fil Support', () => {
    const h = setup();
    h.event({
      type: 'support.message',
      id: 's1',
      at: 5,
      data: {
        conversationId: 'cv_s',
        message: {id: 's1', official: true, displayName: 'Support DSI', type: 'text', body: 'Bonjour', createdAt: 5},
      },
    });
    expect(h.ports.support.receive).toHaveBeenCalledTimes(1);
    const [message] = (h.ports.support.receive.mock.calls[0] as unknown) as [{id: string; official: boolean}];
    expect(message.id).toBe('s1');
    expect(message.official).toBe(true);
  });
});

describe('realtimeStore : événements d\'appel', () => {
  const callEvent = (id: string, type: CallEvent['type'] = 'call.incoming'): RealtimeEvent => ({
    type,
    id,
    at: 1,
    data: {callId: id.split(':')[0]},
  });

  it('remis aux abonnés, dédoublonnés, désabonnement possible', () => {
    const h = setup();
    const got: string[] = [];
    const off = h.store.subscribeCalls(e => got.push(e.id));
    h.event(callEvent('c1:call.incoming'));
    h.event(callEvent('c1:call.incoming'));
    h.event(callEvent('c1:call.ended', 'call.ended'));
    off();
    h.event(callEvent('c2:call.incoming'));
    expect(got).toEqual(['c1:call.incoming', 'c1:call.ended']);
    expect(h.ports.chat.receive).not.toHaveBeenCalled();
  });

  it('un abonné qui plante ne bloque pas les autres', () => {
    const h = setup();
    const got: string[] = [];
    h.store.subscribeCalls(() => {
      throw new Error('boum');
    });
    h.store.subscribeCalls(e => got.push(e.id));
    h.event(callEvent('c1:call.incoming'));
    expect(got).toEqual(['c1:call.incoming']);
  });
});

describe('realtimeStore : resynchronisation à l\'ouverture', () => {
  it('relit la liste ; rattrape la discussion active et le Support seulement s\'ils sont affichés', () => {
    const h = setup();
    h.open();
    expect(h.ports.conversations.reload).toHaveBeenCalledTimes(1);
    expect(h.ports.chat.catchUp).not.toHaveBeenCalled();
    expect(h.ports.support.catchUp).not.toHaveBeenCalled();

    h.store.setActiveChat('cv_9');
    h.store.setSupportOpen(true);
    h.open();
    expect(h.ports.chat.catchUp).toHaveBeenCalledWith('cv_9');
    expect(h.ports.support.catchUp).toHaveBeenCalledTimes(1);

    h.store.setActiveChat(null);
    h.store.setSupportOpen(false);
    h.open();
    expect(h.ports.chat.catchUp).toHaveBeenCalledTimes(1);
    expect(h.ports.support.catchUp).toHaveBeenCalledTimes(1);
  });

  it('signale la resynchronisation aux abonnés (appels)', () => {
    const h = setup();
    const seen = jest.fn();
    const off = h.store.subscribeResync(seen);
    h.open();
    off();
    h.open();
    expect(seen).toHaveBeenCalledTimes(1);
  });

  it('la liste relue à l\'ouverture compte pour le délai de 5 s', () => {
    const h = setup();
    h.ports.conversations.applyIncoming.mockReturnValue(false);
    h.open();
    h.event(msgEvent('m1'));
    expect(h.ports.conversations.reload).toHaveBeenCalledTimes(1);
  });
});

describe('realtimeStore : cycle de vie', () => {
  it('démarre au premier plan avec une preuve ; s\'arrête en arrière-plan ; reprend au retour', () => {
    const h = setup();
    const off = h.store.bindLifecycle();
    expect(h.client.start).toHaveBeenCalledTimes(1);
    h.setForeground(false);
    expect(h.client.stop).toHaveBeenCalledTimes(1);
    h.setForeground(true);
    expect(h.client.start).toHaveBeenCalledTimes(2);
    off();
    expect(h.client.stop).toHaveBeenCalledTimes(2);
  });

  it('sans preuve ou après déconnexion : jamais ouverte', () => {
    const h = setup();
    h.setProof(false);
    h.store.bindLifecycle();
    expect(h.client.start).not.toHaveBeenCalled();
    h.setProof(true);
    expect(h.client.start).toHaveBeenCalledTimes(1);
    h.setProof(false);
    expect(h.client.stop).toHaveBeenCalled();
  });

  it('reset : ferme et oublie la discussion active et les événements vus', () => {
    const h = setup();
    h.store.setActiveChat('cv_1');
    h.event(msgEvent('m1'));
    h.store.reset();
    expect(h.client.stop).toHaveBeenCalled();
    h.open();
    expect(h.ports.chat.catchUp).not.toHaveBeenCalled();
    h.event(msgEvent('m1'));
    expect(h.ports.chat.receive).toHaveBeenCalledTimes(2);
  });
});

describe('realtimeStore : notifications (compteur de non lus)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-11-29T10:00:00Z'));
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  const supportEvent = (id: string): RealtimeEvent => ({
    type: 'support.message',
    id,
    at: 5,
    data: {message: {id, official: true, displayName: 'Support DSI', type: 'text', body: 'Salut', createdAt: 5}},
  });

  it('un message relit les notifications ; une discussion non affichée n\'est pas marquée lue', async () => {
    const h = setup({}, () => Date.now());
    h.event(msgEvent('m1'));
    await jest.advanceTimersByTimeAsync(0);
    expect(h.ports.notifications.reload).toHaveBeenCalledTimes(1);
    expect(h.ports.notifications.markConversationRead).not.toHaveBeenCalled();
  });

  it('discussion affichée : relecture puis marquée lue', async () => {
    const h = setup({}, () => Date.now());
    h.store.setActiveChat('cv_1');
    h.event(msgEvent('m1'));
    await jest.advanceTimersByTimeAsync(0);
    expect(h.ports.notifications.reload).toHaveBeenCalledTimes(1);
    expect(h.ports.notifications.markConversationRead).toHaveBeenCalledWith('cv_1');
  });

  it('autre discussion que celle affichée : pas marquée lue', async () => {
    const h = setup({}, () => Date.now());
    h.store.setActiveChat('cv_1');
    h.event(msgEvent('m1', 'cv_2'));
    await jest.advanceTimersByTimeAsync(0);
    expect(h.ports.notifications.markConversationRead).not.toHaveBeenCalled();
  });

  it('Support affiché : réponse de l\'équipe marquée lue', async () => {
    const h = setup({}, () => Date.now());
    h.store.setSupportOpen(true);
    h.event(supportEvent('s1'));
    await jest.advanceTimersByTimeAsync(0);
    expect(h.ports.notifications.markSupportRead).toHaveBeenCalledTimes(1);
  });

  it('Support fermé : seulement relu', async () => {
    const h = setup({}, () => Date.now());
    h.event(supportEvent('s1'));
    await jest.advanceTimersByTimeAsync(0);
    expect(h.ports.notifications.reload).toHaveBeenCalledTimes(1);
    expect(h.ports.notifications.markSupportRead).not.toHaveBeenCalled();
  });

  it('rafale : au plus une relecture toutes les 5 s, la dernière toujours faite et les messages affichés marqués lus', async () => {
    const h = setup({}, () => Date.now());
    h.store.setActiveChat('cv_1');
    h.event(msgEvent('m1'));
    await jest.advanceTimersByTimeAsync(0);
    h.event(msgEvent('m2'));
    h.event(msgEvent('m3'));
    await jest.advanceTimersByTimeAsync(NOTIFICATIONS_RELOAD_MIN_INTERVAL_MS - 1);
    expect(h.ports.notifications.reload).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(h.ports.notifications.reload).toHaveBeenCalledTimes(2);
    expect(h.ports.notifications.markConversationRead).toHaveBeenCalledTimes(2);
  });

  it('une relecture qui échoue ne casse rien', async () => {
    const h = setup({}, () => Date.now());
    h.ports.notifications.reload.mockImplementation(async () => {
      throw new Error('réseau');
    });
    h.event(msgEvent('m1'));
    await jest.advanceTimersByTimeAsync(0);
    h.event(msgEvent('m2'));
    await jest.advanceTimersByTimeAsync(NOTIFICATIONS_RELOAD_MIN_INTERVAL_MS);
    expect(h.ports.notifications.reload).toHaveBeenCalledTimes(2);
  });

  it('à l\'ouverture : notifications relues', async () => {
    const h = setup({}, () => Date.now());
    h.open();
    await jest.advanceTimersByTimeAsync(0);
    expect(h.ports.notifications.reload).toHaveBeenCalledTimes(1);
  });

  it('reset annule une relecture en attente', async () => {
    const h = setup({}, () => Date.now());
    h.event(msgEvent('m1'));
    await jest.advanceTimersByTimeAsync(0);
    h.event(msgEvent('m2')); // en attente (5 s)
    h.store.reset();
    await jest.advanceTimersByTimeAsync(10_000);
    expect(h.ports.notifications.reload).toHaveBeenCalledTimes(1);
  });
});

describe('realtimeStore : ensureLifecycle et discussion active', () => {
  it('ensureLifecycle : branché une seule fois, rebranchable après reset', () => {
    const h = setup();
    h.store.ensureLifecycle();
    h.store.ensureLifecycle();
    expect(h.client.start).toHaveBeenCalledTimes(1);
    h.store.reset();
    h.store.ensureLifecycle();
    expect(h.client.start).toHaveBeenCalledTimes(2);
  });

  it('reset : plus de reprise automatique tant que la Communauté n\'est pas rouverte', () => {
    const h = setup();
    h.store.ensureLifecycle();
    h.store.reset();
    h.client.start.mockClear();
    h.setForeground(true);
    h.setProof(true);
    expect(h.client.start).not.toHaveBeenCalled();
  });

  it('releaseActiveChat : ne vide que la discussion encore affichée', () => {
    const h = setup();
    h.store.setActiveChat('cv_B'); // la nouvelle discussion s'affiche avant que l'ancienne se ferme
    h.store.releaseActiveChat('cv_A');
    h.open();
    expect(h.ports.chat.catchUp).toHaveBeenCalledWith('cv_B');
    h.store.releaseActiveChat('cv_B');
    h.open();
    expect(h.ports.chat.catchUp).toHaveBeenCalledTimes(1);
  });
});
