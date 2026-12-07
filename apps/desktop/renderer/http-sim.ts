/**
 * A simulated HTTP API for the HTTP Explorer: one generic REST server described per case
 * (resources, fields, auth, special routes, limits). Nothing leaves the app. The server's
 * state is rebuilt by replaying the learner's request log, so it is deterministic.
 */

export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type Method = (typeof METHODS)[number];

export interface HeaderRow {
  readonly name: string;
  readonly value: string;
}

export interface SimRequest {
  readonly method: Method;
  readonly url: string;
  readonly headers: readonly HeaderRow[];
  readonly body: string;
}

export interface SimResponse {
  /** 0 when no response came back (bad URL, unknown host). */
  readonly status: number;
  readonly statusText: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: unknown;
  readonly ms: number;
}

export interface FieldSpec {
  readonly name: string;
  readonly type: 'string' | 'number' | 'boolean' | 'date';
  readonly required?: boolean;
  /** Longest string, or largest number. */
  readonly max?: number;
  readonly min?: number;
  /** Set by the server; sending it is an error. */
  readonly readOnly?: boolean;
}

type Item = Readonly<Record<string, unknown>> & { readonly id: number };

export interface ResourceSpec {
  readonly name: string;
  /** Singular, for messages ("Note 9 not found"). */
  readonly label: string;
  readonly fields: readonly FieldSpec[];
  readonly seed: readonly Item[];
  /** Whether POST, PUT, PATCH and DELETE are allowed. */
  readonly write: boolean;
  /** Query parameters that filter the list by equality. */
  readonly filters?: readonly string[];
  /** No two items may share these values (409 Conflict). */
  readonly unique?: { readonly fields: readonly string[]; readonly message: string };
  /** Items that cannot be changed or deleted (409 Conflict). */
  readonly locked?: { readonly field: string; readonly value: unknown; readonly message: string };
  /** Defaults the server sets on create. */
  readonly defaults?: Readonly<Record<string, unknown>>;
}

export interface RouteContext {
  readonly query: URLSearchParams;
  readonly json: unknown;
  readonly authed: boolean;
  readonly twisted: boolean;
}

export interface RouteSpec {
  readonly method: Method;
  readonly path: string;
  /** Routes that need no auth even when the API requires it everywhere (a login). */
  readonly open?: boolean;
  readonly doc: string;
  readonly handle: (ctx: RouteContext) => {
    status: number;
    body: unknown;
    headers?: Record<string, string>;
  };
}

export type AuthSpec =
  | { readonly kind: 'none' }
  | { readonly kind: 'bearer'; readonly token: string; readonly how: string }
  | { readonly kind: 'header'; readonly header: string; readonly value: string }
  | { readonly kind: 'query'; readonly param: string; readonly value: string };

export interface ApiSpec {
  readonly title: string;
  readonly host: string;
  readonly auth: AuthSpec;
  /** Which requests need auth. */
  readonly authOn: 'none' | 'writes' | 'all';
  readonly resources: readonly ResourceSpec[];
  readonly routes?: readonly RouteSpec[];
  /** Requests to this path are limited per simulated minute. */
  readonly rateLimit?: { readonly path: string; readonly max: number };
  /** This path always fails on the server. */
  readonly brokenPath?: string;
  /** With Idempotency-Key, a repeated create returns the first result. */
  readonly idempotent?: string;
  /** The v2 change that arrives with the twist: a field renamed. */
  readonly rename: { readonly resource: string; readonly from: string; readonly to: string };
}

/** A sent request, or a pause (waiting out a rate limit), in the learner's log. */
export type LogEntry =
  | {
      readonly kind: 'request';
      readonly request: SimRequest;
      readonly response: SimResponse;
      readonly twisted: boolean;
      readonly predicted: number | null;
      readonly note: string;
    }
  | { readonly kind: 'wait'; readonly seconds: number };

export const STATUS_TEXT: Readonly<Record<number, string>> = {
  0: 'No response',
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  410: 'Gone',
  415: 'Unsupported Media Type',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
};

/** Simulated seconds each request takes on the clock (for rate limits). */
const SECONDS_PER_REQUEST = 2;
const RATE_WINDOW = 60;

interface ServerState {
  items: Record<string, Item[]>;
  nextId: Record<string, number>;
  clock: number;
  /** Times of rate-limited requests. */
  hits: number[];
  /** Idempotency-Key → the first response. */
  keys: Record<string, { status: number; body: unknown; headers: Record<string, string> }>;
}

const initialState = (spec: ApiSpec): ServerState => ({
  items: Object.fromEntries(spec.resources.map((r) => [r.name, [...r.seed]])),
  nextId: Object.fromEntries(
    spec.resources.map((r) => [r.name, Math.max(0, ...r.seed.map((item) => item.id)) + 1]),
  ),
  clock: 0,
  hits: [],
  keys: {},
});

const header = (request: SimRequest, name: string): string | undefined =>
  request.headers.find((row) => row.name.trim().toLowerCase() === name.toLowerCase())?.value.trim();

/** A steady, made-up duration so responses feel real without being random. */
const fakeMs = (text: string) => {
  let sum = 0;
  for (const char of text) sum = (sum * 31 + char.charCodeAt(0)) % 997;
  return 40 + (sum % 180);
};

const version = (twisted: boolean) => (twisted ? 'v2' : 'v1');

const outward = (spec: ApiSpec, resource: string, item: Item, twisted: boolean): Item => {
  if (!twisted || spec.rename.resource !== resource || !(spec.rename.from in item)) return item;
  const { [spec.rename.from]: value, ...rest } = item;
  return { ...rest, [spec.rename.to]: value } as Item;
};

/** Checks a JSON body against the resource's fields. Returns an error message or the values. */
const validate = (
  spec: ApiSpec,
  resource: ResourceSpec,
  json: unknown,
  partial: boolean,
  twisted: boolean,
): string | Record<string, unknown> => {
  if (typeof json !== 'object' || json === null || Array.isArray(json))
    return 'The body must be a JSON object.';
  const renamed = twisted && spec.rename.resource === resource.name;
  const values: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(json)) {
    if (renamed && key === spec.rename.from)
      return `Unknown field "${key}". In v2 it is called "${spec.rename.to}".`;
    const name = renamed && key === spec.rename.to ? spec.rename.from : key;
    const field = resource.fields.find((f) => f.name === name);
    if (!field || name === 'id') return `Unknown field "${key}".`;
    if (field.readOnly) return `"${key}" is set by the server; leave it out.`;
    const ok =
      field.type === 'number'
        ? typeof value === 'number'
        : field.type === 'boolean'
          ? typeof value === 'boolean'
          : typeof value === 'string';
    if (!ok) return `"${key}" must be a ${field.type === 'date' ? 'date string' : field.type}.`;
    if (field.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value as string))
      return `"${key}" must be a date like 2026-12-31.`;
    if (field.type === 'string' && field.max !== undefined && (value as string).length > field.max)
      return `"${key}" is longer than ${field.max} characters.`;
    if (field.type === 'string' && !(value as string).trim()) return `"${key}" cannot be empty.`;
    if (
      field.type === 'number' &&
      ((field.max !== undefined && (value as number) > field.max) ||
        (field.min !== undefined && (value as number) < field.min))
    )
      return `"${key}" must be between ${field.min ?? 0} and ${field.max}.`;
    values[name] = value;
  }
  if (!partial)
    for (const field of resource.fields)
      if (field.required && !(field.name in values)) {
        const shown = renamed && field.name === spec.rename.from ? spec.rename.to : field.name;
        return `"${shown}" is required.`;
      }
  return values;
};

const reply = (
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): { status: number; body: unknown; headers: Record<string, string> } => ({
  status,
  body,
  headers,
});

const handle = (
  spec: ApiSpec,
  state: ServerState,
  request: SimRequest,
  twisted: boolean,
): { status: number; body: unknown; headers: Record<string, string> } => {
  let url: URL;
  try {
    url = new URL(request.url.trim());
  } catch {
    return reply(0, 'That is not a valid URL. It needs to start with https:// and a host.');
  }
  if (url.host !== spec.host)
    return reply(
      0,
      `Could not resolve host: ${url.host || '(none)'}. Check the base URL in the docs.`,
    );

  const segments = url.pathname.split('/').filter(Boolean);
  const [apiVersion, ...rest] = segments;
  if (apiVersion === 'v1' && twisted)
    return reply(410, {
      error: 'API v1 has been retired. Use /v2: see the changelog in the docs.',
    });
  if (apiVersion !== version(twisted))
    return reply(404, {
      error: `Unknown path ${url.pathname}. Paths start with /${version(twisted)}.`,
    });
  const path = `/${rest.join('/')}`;

  const json = (() => {
    if (!request.body.trim()) return undefined;
    try {
      return JSON.parse(request.body) as unknown;
    } catch {
      return Symbol.for('invalid');
    }
  })();
  // Checked after authentication, as real servers do: credentials first, then the body.
  const bodyError = () => {
    const sendsBody =
      request.method !== 'GET' && request.method !== 'DELETE' && request.body.trim();
    if (sendsBody && !/application\/json/i.test(header(request, 'Content-Type') ?? ''))
      return reply(415, { error: 'Send JSON with the header Content-Type: application/json.' });
    if (json === Symbol.for('invalid')) return reply(400, { error: 'The body is not valid JSON.' });
    return null;
  };

  const authed = (() => {
    const auth = spec.auth;
    if (auth.kind === 'none') return true;
    if (auth.kind === 'bearer') return header(request, 'Authorization') === `Bearer ${auth.token}`;
    if (auth.kind === 'header') return header(request, auth.header) === auth.value;
    return url.searchParams.get(auth.param) === auth.value;
  })();
  const authError = () => {
    const auth = spec.auth;
    const missing =
      auth.kind === 'bearer'
        ? !header(request, 'Authorization')
        : auth.kind === 'header'
          ? !header(request, auth.header)
          : auth.kind === 'query'
            ? !url.searchParams.get(auth.param)
            : false;
    return reply(
      401,
      {
        error: missing
          ? 'Missing credentials. See Authentication in the docs.'
          : 'Invalid credentials.',
      },
      auth.kind === 'bearer' ? { 'WWW-Authenticate': 'Bearer' } : {},
    );
  };
  const needsAuth = (method: Method, open = false) =>
    !open && (spec.authOn === 'all' || (spec.authOn === 'writes' && method !== 'GET'));

  // Special routes first.
  const routes = (spec.routes ?? []).filter((route) => route.path === path);
  if (routes.length) {
    const route = routes.find((r) => r.method === request.method);
    if (!route)
      return reply(
        405,
        { error: `${request.method} is not allowed here.` },
        { Allow: routes.map((r) => r.method).join(', ') },
      );
    if (needsAuth(route.method, route.open) && !authed) return authError();
    const routeBodyError = bodyError();
    if (routeBodyError) return routeBodyError;
    if (spec.rateLimit?.path === path) {
      state.hits = state.hits.filter((at) => state.clock - at < RATE_WINDOW);
      if (state.hits.length >= spec.rateLimit.max) {
        const wait = RATE_WINDOW - (state.clock - state.hits[0]!);
        return reply(429, { error: 'Rate limit reached.' }, { 'Retry-After': String(wait) });
      }
      state.hits.push(state.clock);
    }
    if (spec.brokenPath === path)
      return reply(500, {
        error: 'Internal Server Error',
        requestId: `req_${fakeMs(path)}${state.clock}`,
      });
    const result = route.handle({ query: url.searchParams, json, authed, twisted });
    return reply(result.status, result.body, result.headers);
  }
  if (spec.brokenPath === path)
    return reply(500, {
      error: 'Internal Server Error',
      requestId: `req_${fakeMs(path)}${state.clock}`,
    });

  const [name, idText, ...extra] = rest;
  const resource = spec.resources.find((r) => r.name === name);
  if (!resource || extra.length)
    return reply(404, { error: `No route for ${request.method} ${url.pathname}.` });
  if (needsAuth(request.method) && !authed) return authError();
  const resourceBodyError = bodyError();
  if (resourceBodyError) return resourceBodyError;
  const items = state.items[resource.name]!;
  const show = (item: Item) => outward(spec, resource.name, item, twisted);
  const label = resource.label[0]!.toUpperCase() + resource.label.slice(1);

  if (idText === undefined) {
    if (request.method === 'GET') {
      let list = items;
      for (const filter of resource.filters ?? []) {
        const wanted = url.searchParams.get(filter);
        if (wanted !== null) list = list.filter((item) => String(item[filter]) === wanted);
      }
      const limit = Number(url.searchParams.get('limit'));
      if (limit > 0) list = list.slice(0, limit);
      return reply(200, { data: list.map(show), count: list.length });
    }
    if (request.method !== 'POST' || !resource.write)
      return reply(
        405,
        { error: `${request.method} is not allowed on /${resource.name}.` },
        { Allow: resource.write ? 'GET, POST' : 'GET' },
      );
    const key = spec.idempotent === resource.name ? header(request, 'Idempotency-Key') : undefined;
    if (key && state.keys[key])
      return reply(200, state.keys[key]!.body, {
        ...state.keys[key]!.headers,
        'Idempotent-Replayed': 'true',
      });
    const values = validate(spec, resource, json ?? {}, false, twisted);
    if (typeof values === 'string') return reply(400, { error: values });
    const candidate = { ...resource.defaults, ...values };
    if (
      resource.unique &&
      items.some((item) => resource.unique!.fields.every((f) => item[f] === candidate[f]))
    )
      return reply(409, { error: resource.unique.message });
    const id = state.nextId[resource.name]!;
    state.nextId[resource.name] = id + 1;
    const item = { id, ...candidate } as Item;
    items.push(item);
    const location = `/${version(twisted)}/${resource.name}/${id}`;
    if (key) state.keys[key] = { status: 201, body: show(item), headers: { Location: location } };
    return reply(201, show(item), { Location: location });
  }

  const id = Number(idText);
  const index = items.findIndex((item) => item.id === id);
  const allowed = resource.write ? 'GET, PUT, PATCH, DELETE' : 'GET';
  if (request.method === 'POST' || (!resource.write && request.method !== 'GET'))
    return reply(
      405,
      { error: `${request.method} is not allowed on one ${resource.label}.` },
      { Allow: allowed },
    );
  if (index < 0) return reply(404, { error: `${label} ${idText} not found.` });
  const item = items[index]!;
  if (request.method === 'GET') return reply(200, show(item));
  if (resource.locked && item[resource.locked.field] === resource.locked.value)
    return reply(409, { error: resource.locked.message.replace('{id}', String(id)) });
  if (request.method === 'DELETE') {
    items.splice(index, 1);
    return reply(204, null);
  }
  const values = validate(spec, resource, json ?? {}, request.method === 'PATCH', twisted);
  if (typeof values === 'string') return reply(400, { error: values });
  const updated = {
    ...(request.method === 'PUT' ? { ...resource.defaults } : item),
    ...values,
    id,
  } as Item;
  items[index] = updated;
  return reply(200, show(updated));
};

/** Replays the log to rebuild the server, then answers a new request. */
export const sendRequest = (
  spec: ApiSpec,
  log: readonly LogEntry[],
  request: SimRequest,
  twisted: boolean,
): SimResponse => {
  const state = initialState(spec);
  for (const entry of log) {
    if (entry.kind === 'wait') state.clock += entry.seconds;
    else {
      handle(spec, state, entry.request, entry.twisted);
      state.clock += SECONDS_PER_REQUEST;
    }
  }
  const result = handle(spec, state, request, twisted);
  return {
    status: result.status,
    statusText: STATUS_TEXT[result.status] ?? '',
    headers:
      result.status === 0
        ? {}
        : {
            ...(result.body !== null && result.status !== 0
              ? { 'Content-Type': 'application/json' }
              : {}),
            ...result.headers,
          },
    body: result.body,
    ms: result.status === 0 ? 0 : fakeMs(`${request.method}${request.url}${log.length}`),
  };
};

/** The reference docs for the API as the learner sees it now. */
export const apiDocs = (spec: ApiSpec, twisted: boolean) => {
  const base = `https://${spec.host}/${version(twisted)}`;
  const auth = spec.auth;
  const authText =
    auth.kind === 'none'
      ? 'No authentication.'
      : auth.kind === 'bearer'
        ? `Send the header Authorization: Bearer <token>. ${auth.how}`
        : auth.kind === 'header'
          ? `Send the header ${auth.header}: ${auth.value}.`
          : `Add ?${auth.param}=${auth.value} to the URL.`;
  const authScope =
    spec.authOn === 'all'
      ? 'Every request'
      : spec.authOn === 'writes'
        ? 'Requests that change data'
        : 'Nothing';
  const fieldName = (resource: string, name: string) =>
    twisted && spec.rename.resource === resource && spec.rename.from === name
      ? spec.rename.to
      : name;
  return {
    base,
    auth: auth.kind === 'none' ? authText : `${authScope} needs it. ${authText}`,
    endpoints: [
      ...(spec.routes ?? []).map((route) => ({
        line: `${route.method} ${route.path}`,
        doc: route.doc,
      })),
      ...spec.resources.flatMap((r) => [
        {
          line: `GET /${r.name}`,
          doc: `List ${r.name}.${r.filters?.length ? ` Filter with ${r.filters.map((f) => `?${f}=`).join(', ')}.` : ''} ?limit= for fewer.`,
        },
        { line: `GET /${r.name}/{id}`, doc: `One ${r.label}.` },
        ...(r.write
          ? [
              { line: `POST /${r.name}`, doc: `Create a ${r.label}. JSON body.` },
              { line: `PATCH /${r.name}/{id}`, doc: 'Change some fields.' },
              { line: `DELETE /${r.name}/{id}`, doc: `Delete a ${r.label}.` },
            ]
          : []),
      ]),
    ],
    fields: spec.resources.map((r) => ({
      resource: r.name,
      fields: r.fields.map((f) =>
        [
          fieldName(r.name, f.name),
          f.type,
          f.required ? 'required' : '',
          f.readOnly ? 'set by server' : '',
          f.type === 'string' && f.max ? `max ${f.max} chars` : '',
          f.type === 'number' && f.max !== undefined ? `${f.min ?? 0} to ${f.max}` : '',
        ]
          .filter(Boolean)
          .join(' · '),
      ),
    })),
    changelog: twisted
      ? `v2: v1 is retired (410 Gone). "${spec.rename.from}" on ${spec.rename.resource} is now "${spec.rename.to}".`
      : null,
  };
};
