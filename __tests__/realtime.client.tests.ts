import {createRealtimeClient} from '@core/network/realtime/realtimeClient';
import type {
  RealtimeDeps,
  RealtimeEvent,
  RealtimeProbeResult,
  RealtimeStatus,
  RealtimeStopReason,
  SocketLike,
} from '@core/network/realtime/types';

class FakeSocket implements SocketLike {
  readyState = 1;
  sent: string[] = [];
  closedWith: number | null = null;
  /** Le serveur répond `pong` à chaque `ping` (désactivé pour tester le silence). */
  autoPong = true;
  onopen: SocketLike['onopen'] = null;
  onmessage: SocketLike['onmessage'] = null;
  onclose: SocketLike['onclose'] = null;
  onerror: SocketLike['onerror'] = null;
  constructor(readonly url: string, readonly headers: Record<string, string>) {}
  send(data: string) {
    this.sent.push(data);
    if (data === 'ping' && this.autoPong) {
      this.emit('pong');
    }
  }
  close(code?: number) {
    this.closedWith = code ?? 1000;
    this.readyState = 3;
  }
  /** Le serveur envoie une trame. */
  emit(frame: unknown) {
    this.onmessage?.({data: typeof frame === 'string' ? frame : JSON.stringify(frame)});
  }
  /** Le serveur (ou le réseau) ferme la connexion. */
  serverClose(code: number) {
    this.readyState = 3;
    this.onclose?.({code});
  }
}

const MIN = 60_000;

function hello(expiresInMs = 60 * MIN) {
  const t = Date.now();
  return {t: 'hello', v: 1, memberId: 'DSI-0001', serverTime: t, expiresAt: t + expiresInMs};
}

function setup(over: Partial<RealtimeDeps> = {}) {
  const sockets: FakeSocket[] = [];
  const statuses: Array<[RealtimeStatus, RealtimeStopReason | undefined]> = [];
  const events: RealtimeEvent[] = [];
  let opens = 0;
  let proof: string | null = 'proof-1';
  const renewProof = jest.fn(async () => {
    proof = 'proof-2';
    return proof;
  });
  const client = createRealtimeClient({
    getUrl: () => 'wss://community.example.invalid/api/community/ws',
    getProof: () => proof,
    renewProof,
    random: () => 0.5, // aucune part aléatoire : délais exacts
    createSocket: (url, headers) => {
      const s = new FakeSocket(url, headers);
      sockets.push(s);
      return s;
    },
    ...over,
  });
  client.subscribe({
    onStatus: (s, r) => statuses.push([s, r]),
    onEvent: e => events.push(e),
    onOpen: () => {
      opens += 1;
    },
  });
  const last = () => sockets[sockets.length - 1];
  const tick = (ms: number) => jest.advanceTimersByTimeAsync(ms);
  return {client, sockets, statuses, events, last, tick, renewProof, opens: () => opens, setProof: (p: string | null) => { proof = p; }};
}

describe('realtimeClient', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-11-29T10:00:00Z'));
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('ouvre avec la preuve en en-tête, puis passe à open au hello', async () => {
    const h = setup();
    h.client.start();
    expect(h.sockets).toHaveLength(1);
    expect(h.last().url).toBe('wss://community.example.invalid/api/community/ws');
    expect(h.last().headers).toEqual({'X-Access-Proof': 'proof-1'});
    expect(h.client.getStatus()).toBe('connecting');
    h.last().emit(hello());
    expect(h.client.getStatus()).toBe('open');
    expect(h.opens()).toBe(1);
  });

  it('ignore les trames avant hello et les types inconnus, remet les événements connus', () => {
    const h = setup();
    h.client.start();
    h.last().emit({t: 'event', type: 'message.created', id: 'm0', at: 1, data: {}});
    h.last().emit(hello());
    h.last().emit({t: 'event', type: 'futur.truc', id: 'x', at: 1, data: {}});
    h.last().emit({t: 'event', type: 'message.created', id: 'm1', at: 2, data: {conversationId: 'c1'}});
    expect(h.events.map(e => e.id)).toEqual(['m1']);
  });

  it('sans preuve : arrêt no_proof, aucune connexion', () => {
    const h = setup();
    h.setProof(null);
    h.client.start();
    expect(h.sockets).toHaveLength(0);
    expect(h.statuses[h.statuses.length - 1]).toEqual(['stopped', 'no_proof']);
  });

  it('battement : ping toutes les 25 s ; le pong évite la fermeture', async () => {
    const h = setup();
    h.client.start();
    h.last().emit(hello());
    await h.tick(25_000);
    expect(h.last().sent).toEqual(['ping']);
    await h.tick(10_000);
    expect(h.last().closedWith).toBeNull();
    expect(h.client.getStatus()).toBe('open');
  });

  it('sans pong après 10 s : connexion fermée puis rouverte', async () => {
    const h = setup();
    h.client.start();
    h.last().autoPong = false;
    h.last().emit(hello());
    await h.tick(25_000);
    await h.tick(10_000);
    expect(h.sockets[0].closedWith).toBe(4000);
    expect(h.client.getStatus()).toBe('waiting');
    await h.tick(1_000);
    expect(h.sockets).toHaveLength(2);
  });

  it('pas de hello dans les 10 s : fermeture et nouvel essai', async () => {
    const h = setup();
    h.client.start();
    await h.tick(10_000);
    expect(h.sockets[0].closedWith).toBe(4000);
    await h.tick(1_000);
    expect(h.sockets).toHaveLength(2);
  });

  it('reconnexion : 1 s après une coupure, puis 2 s si l\'ouverture échoue', async () => {
    const h = setup();
    h.client.start();
    h.last().emit(hello());
    h.last().serverClose(1006);
    expect(h.client.getStatus()).toBe('waiting');
    await h.tick(999);
    expect(h.sockets).toHaveLength(1);
    await h.tick(1);
    expect(h.sockets).toHaveLength(2);
    h.last().serverClose(1006); // échec avant hello
    await h.tick(1_999);
    expect(h.sockets).toHaveLength(2);
    await h.tick(1);
    expect(h.sockets).toHaveLength(3);
  });

  it('une connexion tenue plus de 30 s remet l\'attente à zéro', async () => {
    const h = setup();
    h.client.start();
    h.last().serverClose(1006); // échec 1 : attente 1 s
    await h.tick(1_000);
    h.last().serverClose(1006); // échec 2 : attente 2 s
    await h.tick(2_000);
    h.last().emit(hello());
    await h.tick(31_000);
    h.last().serverClose(1006);
    await h.tick(1_000); // 1 s, pas 4 s
    expect(h.sockets).toHaveLength(4);
  });

  it('fermeture 4401 : preuve renouvelée puis reconnexion avec la nouvelle', async () => {
    const h = setup();
    h.client.start();
    h.last().emit(hello());
    h.last().serverClose(4401);
    await h.tick(0);
    expect(h.renewProof).toHaveBeenCalledTimes(1);
    expect(h.sockets).toHaveLength(2);
    expect(h.last().headers['X-Access-Proof']).toBe('proof-2');
  });

  it('4401 sans nouvelle preuve possible : arrêt proof_rejected', async () => {
    const h = setup({renewProof: async () => null});
    h.client.start();
    h.last().emit(hello());
    h.last().serverClose(4401);
    await h.tick(0);
    expect(h.client.getStatus()).toBe('stopped');
    expect(h.statuses[h.statuses.length - 1]).toEqual(['stopped', 'proof_rejected']);
  });

  it('4409 : une reconnexion, puis arrêt si cela se répète (pas de boucle)', async () => {
    const h = setup();
    h.client.start();
    h.last().emit(hello());
    h.last().serverClose(4409);
    await h.tick(1_000);
    expect(h.sockets).toHaveLength(2);
    h.last().emit(hello());
    h.last().serverClose(4409);
    await h.tick(0);
    expect(h.statuses[h.statuses.length - 1]).toEqual(['stopped', 'replaced']);
    await h.tick(120_000);
    expect(h.sockets).toHaveLength(2);
  });

  it('4409 en arrière-plan : arrêt sans reconnexion', async () => {
    const h = setup({isForeground: () => false});
    h.client.start();
    h.last().emit(hello());
    h.last().serverClose(4409);
    await h.tick(60_000);
    expect(h.sockets).toHaveLength(1);
    expect(h.statuses[h.statuses.length - 1]).toEqual(['stopped', 'replaced']);
  });

  it('1009 : arrêt frame_too_large', async () => {
    const h = setup();
    h.client.start();
    h.last().emit(hello());
    h.last().serverClose(1009);
    await h.tick(60_000);
    expect(h.sockets).toHaveLength(1);
    expect(h.statuses[h.statuses.length - 1]).toEqual(['stopped', 'frame_too_large']);
  });

  describe('refus avant ouverture (diagnostic)', () => {
    const run = (result: RealtimeProbeResult) =>
      setup({probe: async () => result});

    it('401 : renouvelle la preuve et rouvre ; un second 401 arrête', async () => {
      const h = run({kind: 'renew'});
      h.client.start();
      h.last().serverClose(1006);
      await h.tick(0);
      expect(h.renewProof).toHaveBeenCalledTimes(1);
      expect(h.sockets).toHaveLength(2);
      h.last().serverClose(1006);
      await h.tick(0);
      expect(h.renewProof).toHaveBeenCalledTimes(1);
      expect(h.statuses[h.statuses.length - 1]).toEqual(['stopped', 'proof_rejected']);
    });

    it('403 : arrêt forbidden, aucune reconnexion', async () => {
      const h = run({kind: 'stop', code: 'PROFILE_INCOMPLETE'});
      h.client.start();
      h.last().serverClose(1006);
      await h.tick(120_000);
      expect(h.sockets).toHaveLength(1);
      expect(h.statuses[h.statuses.length - 1]).toEqual(['stopped', 'forbidden']);
    });

    it('429 : attend le délai indiqué', async () => {
      const h = run({kind: 'wait', seconds: 20});
      h.client.start();
      h.last().serverClose(1006);
      await h.tick(19_999);
      expect(h.sockets).toHaveLength(1);
      await h.tick(1);
      expect(h.sockets).toHaveLength(2);
    });

    it('3 échecs avant hello : repli, nouvel essai après 1 min', async () => {
      const h = run({kind: 'unknown'});
      h.client.start();
      h.last().serverClose(1006); // 1
      await h.tick(1_000);
      h.last().serverClose(1006); // 2
      await h.tick(2_000);
      h.last().serverClose(1006); // 3
      await h.tick(0);
      expect(h.client.getStatus()).toBe('fallback');
      await h.tick(59_999);
      expect(h.sockets).toHaveLength(3);
      await h.tick(1);
      expect(h.sockets).toHaveLength(4);
    });
  });

  it('limite à 10 ouvertures par minute', async () => {
    const h = setup();
    h.client.start();
    for (let i = 0; i < 9; i += 1) {
      h.last().serverClose(4401);
      await h.tick(0);
    }
    expect(h.sockets).toHaveLength(10);
    h.last().serverClose(4401);
    await h.tick(0);
    expect(h.sockets).toHaveLength(10);
    expect(h.client.getStatus()).toBe('waiting');
    await h.tick(60_000);
    expect(h.sockets).toHaveLength(11);
  });

  describe('renouvellement de la preuve', () => {
    it('5 min avant l\'échéance : envoie la trame auth', async () => {
      const h = setup();
      h.client.start();
      h.last().emit(hello(10 * MIN));
      await h.tick(5 * MIN - 1);
      expect(h.renewProof).not.toHaveBeenCalled();
      await h.tick(1);
      expect(h.renewProof).toHaveBeenCalledTimes(1);
      const authFrames = h.last().sent.filter(s => s.includes('"auth"'));
      expect(authFrames).toEqual([JSON.stringify({t: 'auth', proof: 'proof-2'})]);
    });

    it('auth.ok reprogramme le renouvellement avec la nouvelle échéance', async () => {
      const h = setup();
      h.client.start();
      h.last().emit(hello(10 * MIN));
      await h.tick(5 * MIN);
      h.last().emit({t: 'auth.ok', expiresAt: Date.now() + 60 * MIN});
      await h.tick(30 * MIN);
      expect(h.renewProof).toHaveBeenCalledTimes(1);
      await h.tick(30 * MIN);
      expect(h.renewProof).toHaveBeenCalledTimes(2);
    });

    it('auth.error : connexion refermée puis rouverte', async () => {
      const h = setup();
      h.client.start();
      h.last().emit(hello());
      h.last().emit({t: 'auth.error', code: 'ACCESS_PROOF_INVALID'});
      expect(h.sockets[0].closedWith).toBe(4000);
      await h.tick(1_000);
      expect(h.sockets).toHaveLength(2);
    });

    it('tient compte de l\'écart d\'horloge (serverTime)', async () => {
      const h = setup();
      h.client.start();
      const t = Date.now();
      // L'horloge du serveur avance de 1 h sur celle du téléphone.
      h.last().emit({t: 'hello', v: 1, memberId: 'DSI-0001', serverTime: t + 60 * MIN, expiresAt: t + 70 * MIN});
      await h.tick(5 * MIN - 1);
      expect(h.renewProof).not.toHaveBeenCalled();
      await h.tick(1);
      expect(h.renewProof).toHaveBeenCalledTimes(1);
    });
  });

  it('stop : ferme proprement, plus aucune reconnexion', async () => {
    const h = setup();
    h.client.start();
    h.last().emit(hello());
    h.client.stop();
    expect(h.sockets[0].closedWith).toBe(1000);
    expect(h.client.getStatus()).toBe('idle');
    await h.tick(10 * MIN);
    expect(h.sockets).toHaveLength(1);
  });

  it('stop pendant une attente annule la reconnexion', async () => {
    const h = setup();
    h.client.start();
    h.last().emit(hello());
    h.last().serverClose(1006);
    h.client.stop();
    await h.tick(60_000);
    expect(h.sockets).toHaveLength(1);
  });

  it('start deux fois : une seule connexion ; redémarrage possible après stop', () => {
    const h = setup();
    h.client.start();
    h.client.start();
    expect(h.sockets).toHaveLength(1);
    h.client.stop();
    h.client.start();
    expect(h.sockets).toHaveLength(2);
  });

  it('un abonné qui plante ne casse pas la connexion', () => {
    const h = setup();
    h.client.subscribe({
      onEvent: () => {
        throw new Error('abonné défaillant');
      },
    });
    h.client.start();
    h.last().emit(hello());
    h.last().emit({t: 'event', type: 'message.created', id: 'm1', at: 1, data: {}});
    expect(h.events).toHaveLength(1);
    expect(h.client.getStatus()).toBe('open');
  });

  it('se désabonner arrête les notifications', () => {
    const h = setup();
    const seen: string[] = [];
    const off = h.client.subscribe({onStatus: s => seen.push(s)});
    off();
    h.client.start();
    expect(seen).toEqual([]);
  });
});
