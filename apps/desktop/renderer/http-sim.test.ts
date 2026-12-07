import { describe, expect, it } from 'vitest';
import { HTTP_CASES, sentRequests, V2_MISSION } from './http-cases.js';
import { apiDocs, sendRequest, type LogEntry, type Method, type SimRequest } from './http-sim.js';

const api = (id: string) => HTTP_CASES.find((c) => c.id === id)!.api;

/** Sends requests in order, as the learner would, and returns the log. */
const session = (id: string) => {
  const spec = api(id);
  const log: LogEntry[] = [];
  let twisted = false;
  const send = (
    method: Method,
    path: string,
    options: { headers?: Record<string, string>; body?: unknown; host?: string } = {},
  ) => {
    const request: SimRequest = {
      method,
      url: `https://${options.host ?? spec.host}${path}`,
      headers: Object.entries(options.headers ?? {}).map(([name, value]) => ({ name, value })),
      body:
        options.body === undefined
          ? ''
          : typeof options.body === 'string'
            ? options.body
            : JSON.stringify(options.body),
    };
    const response = sendRequest(spec, log, request, twisted);
    log.push({ kind: 'request', request, response, twisted, predicted: null, note: '' });
    return response;
  };
  return {
    send,
    log,
    wait: (seconds: number) => log.push({ kind: 'wait', seconds }),
    twist: () => {
      twisted = true;
    },
  };
};

const json = { 'Content-Type': 'application/json' };

describe('simulated HTTP API', () => {
  it('answers reads, creates and the common errors like a real REST API', () => {
    const s = session('notes');
    const auth = { ...json, Authorization: 'Bearer demo-notes-token' };
    expect(s.send('GET', '/v1/notes').status).toBe(200);
    expect(s.send('GET', '/v1/notes/2').body).toMatchObject({ id: 2, title: 'Ideas' });
    expect(s.send('GET', '/v1/notes/99')).toMatchObject({
      status: 404,
      body: { error: 'Note 99 not found.' },
    });

    const noToken = s.send('POST', '/v1/notes', { headers: json, body: { title: 'x' } });
    expect(noToken.status).toBe(401);
    expect(noToken.headers['WWW-Authenticate']).toBe('Bearer');
    const wrong = s.send('POST', '/v1/notes', {
      headers: { ...json, Authorization: 'Bearer nope' },
      body: { title: 'x' },
    });
    expect(wrong.body).toEqual({ error: 'Invalid credentials.' });

    expect(
      s.send('POST', '/v1/notes', {
        headers: { Authorization: 'Bearer demo-notes-token' },
        body: { title: 'x' },
      }).status,
    ).toBe(415);
    expect(s.send('POST', '/v1/notes', { headers: auth, body: '{"title":' }).status).toBe(400);
    expect(s.send('POST', '/v1/notes', { headers: auth, body: { body: 'no title' } }).body).toEqual(
      { error: '"title" is required.' },
    );
    expect(
      s.send('POST', '/v1/notes', { headers: auth, body: { title: 'x', colour: 'red' } }).body,
    ).toEqual({ error: 'Unknown field "colour".' });

    const created = s.send('POST', '/v1/notes', { headers: auth, body: { title: 'Plan' } });
    expect(created).toMatchObject({ status: 201, headers: { Location: '/v1/notes/4' } });
    expect(created.body).toEqual({ id: 4, title: 'Plan', pinned: false });
    // The server remembers it: state is rebuilt from the log.
    expect(s.send('GET', '/v1/notes/4').status).toBe(200);
    expect(s.send('GET', '/v1/notes?pinned=true').body).toMatchObject({ count: 1 });

    expect(s.send('POST', '/v1/notes/4', { headers: auth, body: {} })).toMatchObject({
      status: 405,
      headers: { Allow: 'GET, PUT, PATCH, DELETE' },
    });
    expect(s.send('DELETE', '/v1/notes/4', { headers: auth }).status).toBe(204);
    expect(s.send('GET', '/v1/notes/4').status).toBe(404);
    expect(s.send('GET', '/v1/notes', { host: 'api.note.test' })).toMatchObject({
      status: 0,
      ms: 0,
    });
    expect(s.send('GET', '/notes').status).toBe(404);
  });

  it('completes every notes mission from a realistic session', () => {
    const s = session('notes');
    const auth = { ...json, Authorization: 'Bearer demo-notes-token' };
    s.send('GET', '/v1/notes');
    s.send('GET', '/v1/notes/2');
    s.send('POST', '/v1/notes', { headers: auth, body: { title: 'Mine' } });
    s.send('GET', '/v1/notes/4');
    s.send('GET', '/v1/notes/42');
    s.send('POST', '/v1/notes', { headers: json, body: { title: 'x' } });
    const sent = sentRequests(s.log);
    for (const mission of HTTP_CASES[0]!.missions)
      expect(mission.done(sent), mission.id).toBe(true);
  });

  it('after the twist, retires v1 and renames a field in v2', () => {
    const s = session('notes');
    const auth = { ...json, Authorization: 'Bearer demo-notes-token' };
    s.twist();
    expect(s.send('GET', '/v1/notes').status).toBe(410);
    expect(s.send('GET', '/v2/notes/1').body).toMatchObject({ id: 1, heading: 'Shopping' });
    expect(s.send('POST', '/v2/notes', { headers: auth, body: { title: 'x' } }).body).toEqual({
      error: 'Unknown field "title". In v2 it is called "heading".',
    });
    expect(s.send('POST', '/v2/notes', { headers: auth, body: {} }).body).toEqual({
      error: '"heading" is required.',
    });
    expect(s.send('POST', '/v2/notes', { headers: auth, body: { heading: 'New' } }).status).toBe(
      201,
    );
    expect(V2_MISSION.done(sentRequests(s.log))).toBe(true);
    const docs = apiDocs(api('notes'), true);
    expect(docs.base).toBe('https://api.notes.test/v2');
    expect(docs.changelog).toContain('"title" on notes is now "heading"');
    expect(docs.fields[0]!.fields[0]).toMatch(/^heading · string · required/);
  });

  it('limits a route per simulated minute and says how long to wait', () => {
    const s = session('library');
    const key = { 'X-Api-Key': 'demo-library-key' };
    for (let i = 0; i < 3; i += 1)
      expect(s.send('GET', '/v1/search?q=small', { headers: key }).status).toBe(200);
    const limited = s.send('GET', '/v1/search?q=small', { headers: key });
    expect(limited.status).toBe(429);
    const wait = Number(limited.headers['Retry-After']);
    expect(wait).toBeGreaterThan(0);
    s.wait(wait);
    const again = s.send('GET', '/v1/search?q=small', { headers: key });
    expect(again.status).toBe(200);
    expect(again.body).toMatchObject({ results: [{ title: 'Small Gods' }] });
    expect(s.send('GET', '/v1/reports', { headers: key }).status).toBe(500);
    expect(s.send('GET', '/v1/books', { headers: { 'X-Api-Key': 'x' } }).status).toBe(401);
  });

  it('replays an order with the same Idempotency-Key and protects shipped orders', () => {
    const s = session('orders');
    const auth = { ...json, Authorization: 'Bearer demo-orders-token', 'Idempotency-Key': 'k1' };
    const first = s.send('POST', '/v1/orders', { headers: auth, body: { item: 'Mugs', qty: 2 } });
    const retry = s.send('POST', '/v1/orders', { headers: auth, body: { item: 'Mugs', qty: 2 } });
    expect(first.status).toBe(201);
    expect(retry).toMatchObject({ status: 200, headers: { 'Idempotent-Replayed': 'true' } });
    expect(retry.body).toEqual(first.body);
    expect(s.send('GET', '/v1/orders', { headers: auth }).body).toMatchObject({ count: 3 });
    expect(s.send('DELETE', '/v1/orders/2', { headers: auth }).status).toBe(409);
    expect(
      s.send('PATCH', '/v1/orders/1', { headers: auth, body: { status: 'shipped' } }).body,
    ).toEqual({ error: '"status" is set by the server; leave it out.' });
  });

  it('enforces unique bookings and number ranges', () => {
    const s = session('rooms');
    const auth = { ...json, Authorization: 'Bearer demo-rooms-token' };
    expect(
      s.send('POST', '/v1/bookings', {
        headers: auth,
        body: { room: 'Cedar', date: '2026-12-14', guests: 2 },
      }).status,
    ).toBe(409);
    expect(
      s.send('POST', '/v1/bookings', {
        headers: auth,
        body: { room: 'Cedar', date: '2026-12-15', guests: 12 },
      }).body,
    ).toEqual({ error: '"guests" must be between 1 and 10.' });
    expect(
      s.send('POST', '/v1/bookings', {
        headers: auth,
        body: { room: 'Cedar', date: '15/12/2026', guests: 2 },
      }).body,
    ).toEqual({ error: '"date" must be a date like 2026-12-31.' });
  });

  it('has a login route that gives the token the rest of the API needs', () => {
    const s = session('club');
    expect(s.send('GET', '/v1/me').status).toBe(401);
    expect(
      s.send('POST', '/v1/login', {
        headers: json,
        body: { email: 'member@club.test', password: 'x' },
      }).status,
    ).toBe(401);
    const login = s.send('POST', '/v1/login', {
      headers: json,
      body: { email: 'member@club.test', password: 'club-practice' },
    });
    const token = (login.body as { token: string }).token;
    expect(s.send('GET', '/v1/me', { headers: { Authorization: `Bearer ${token}` } }).status).toBe(
      200,
    );
    expect(s.send('DELETE', '/v1/login').headers.Allow).toBe('POST');
  });

  it('every case has enough missions and docs to work from', () => {
    for (const item of HTTP_CASES) {
      expect(item.missions.length, item.id).toBeGreaterThanOrEqual(5);
      const docs = apiDocs(item.api, false);
      expect(docs.endpoints.length, item.id).toBeGreaterThan(1);
      expect(item.answerKey).toContain(item.missions[0]!.title);
    }
  });
});
