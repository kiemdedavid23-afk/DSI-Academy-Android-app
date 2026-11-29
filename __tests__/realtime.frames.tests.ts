import {backoffDelayMs} from '@core/network/realtime/backoff';
import {parseFrame} from '@core/network/realtime/frames';

describe('parseFrame', () => {
  it('lit hello', () => {
    const f = parseFrame(
      JSON.stringify({t: 'hello', v: 1, memberId: 'DSI-0001', serverTime: 10, expiresAt: 20}),
    );
    expect(f).toEqual({
      kind: 'hello',
      hello: {v: 1, memberId: 'DSI-0001', serverTime: 10, expiresAt: 20},
    });
  });

  it('hello incomplet : ignoré', () => {
    expect(parseFrame(JSON.stringify({t: 'hello', v: 1}))).toEqual({kind: 'ignored'});
  });

  it('lit un événement connu', () => {
    const f = parseFrame(
      JSON.stringify({
        t: 'event',
        type: 'message.created',
        id: 'm1',
        at: 5,
        data: {conversationId: 'c1'},
      }),
    );
    expect(f).toEqual({
      kind: 'event',
      event: {type: 'message.created', id: 'm1', at: 5, data: {conversationId: 'c1'}},
    });
  });

  it('type inconnu : ignoré sans planter', () => {
    const f = parseFrame(
      JSON.stringify({t: 'event', type: 'futur.truc', id: 'x', at: 1, data: {}}),
    );
    expect(f).toEqual({kind: 'ignored'});
  });

  it('événement sans id ou sans data : ignoré', () => {
    expect(
      parseFrame(JSON.stringify({t: 'event', type: 'call.ended', at: 1, data: {}})),
    ).toEqual({kind: 'ignored'});
    expect(
      parseFrame(JSON.stringify({t: 'event', type: 'call.ended', id: 'a', at: 1})),
    ).toEqual({kind: 'ignored'});
  });

  it('pong en texte brut ou en JSON', () => {
    expect(parseFrame('pong')).toEqual({kind: 'pong'});
    expect(parseFrame(JSON.stringify({t: 'pong', at: 1}))).toEqual({kind: 'pong'});
  });

  it('auth.ok et auth.error', () => {
    expect(parseFrame(JSON.stringify({t: 'auth.ok', expiresAt: 99}))).toEqual({
      kind: 'auth.ok',
      expiresAt: 99,
    });
    expect(parseFrame(JSON.stringify({t: 'auth.error', code: 'X'}))).toEqual({
      kind: 'auth.error',
      code: 'X',
    });
  });

  it('JSON invalide, non texte, tableau : ignorés', () => {
    expect(parseFrame('{pas du json')).toEqual({kind: 'ignored'});
    expect(parseFrame(42)).toEqual({kind: 'ignored'});
    expect(parseFrame(null)).toEqual({kind: 'ignored'});
    expect(parseFrame('[1,2]')).toEqual({kind: 'ignored'});
    expect(parseFrame(JSON.stringify({t: 'inconnue'}))).toEqual({kind: 'ignored'});
  });
});

describe('backoffDelayMs', () => {
  it('double à chaque tentative (sans aléa)', () => {
    expect([0, 1, 2, 3, 4].map(n => backoffDelayMs(n, 0.5))).toEqual([
      1000, 2000, 4000, 8000, 16000,
    ]);
  });

  it('plafonne à 30 s', () => {
    expect(backoffDelayMs(5, 0.5)).toBe(30000);
    expect(backoffDelayMs(50, 0.5)).toBe(30000);
  });

  it('part aléatoire de ± 30 %', () => {
    expect(backoffDelayMs(0, 0)).toBe(700);
    expect(backoffDelayMs(0, 0.999999)).toBeLessThanOrEqual(1300);
    expect(backoffDelayMs(0, 0.999999)).toBeGreaterThan(1290);
  });

  it('tentative négative : traitée comme 0', () => {
    expect(backoffDelayMs(-3, 0.5)).toBe(1000);
  });
});
