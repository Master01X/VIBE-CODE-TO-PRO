import type { LabCase } from './lab-engine.js';
import type { ApiSpec, LogEntry, Method, SimRequest } from './http-sim.js';

type Sent = Extract<LogEntry, { readonly kind: 'request' }>;

export interface HttpMission {
  readonly id: string;
  readonly title: string;
  readonly hint: string;
  readonly done: (sent: readonly Sent[]) => boolean;
}

export interface HttpCase extends LabCase {
  readonly api: ApiSpec;
  readonly missions: readonly HttpMission[];
}

export const sentRequests = (log: readonly LogEntry[]): Sent[] =>
  log.flatMap((entry) => (entry.kind === 'request' ? [entry] : []));

const pathOf = (request: SimRequest) => {
  try {
    return new URL(request.url.trim()).pathname.replace(/^\/v[12]/, '');
  } catch {
    return '';
  }
};

/** A request with this method, a path matching the pattern and this status was sent. */
const sent =
  (method: Method | null, path: RegExp, status: number | ((s: number) => boolean)) =>
  (log: readonly Sent[]) =>
    log.some(
      ({ request, response }) =>
        (method === null || request.method === method) &&
        path.test(pathOf(request)) &&
        (typeof status === 'number' ? response.status === status : status(response.status)),
    );

const query = (request: SimRequest, name: string) => {
  try {
    return new URL(request.url.trim()).searchParams.get(name);
  } catch {
    return null;
  }
};

/** The learner read back (GET) an item they created earlier in the log. */
const readBack = (resource: string) => (log: readonly Sent[]) =>
  log.some(({ request, response }, index) => {
    if (request.method !== 'GET' || response.status !== 200) return false;
    const match = new RegExp(`^/${resource}/(\\d+)$`).exec(pathOf(request));
    return (
      match !== null &&
      log
        .slice(0, index)
        .some(
          (earlier) =>
            earlier.response.status === 201 &&
            pathOf(earlier.request) === `/${resource}` &&
            (earlier.response.body as { id?: number } | null)?.id === Number(match[1]),
        )
    );
  });

const mission = (
  id: string,
  title: string,
  hint: string,
  done: HttpMission['done'],
): HttpMission => ({
  id,
  title,
  hint,
  done,
});

const httpCase = (base: Omit<HttpCase, 'answerKey' | 'twist'>): HttpCase => ({
  ...base,
  twist: `The API moved to v2 while you worked: v1 now answers 410 Gone, and "${base.api.rename.from}" is called "${base.api.rename.to}". Read the changelog and carry on in v2.`,
  answerKey: [
    `API: ${base.api.title} at https://${base.api.host}/v1 (v2 after the twist).`,
    'Missions, each completed when the request log shows it:',
    ...base.missions.map((m) => `- ${m.title} (${m.hint})`),
    `Twist: v1 retired with 410 Gone; "${base.api.rename.from}" renamed "${base.api.rename.to}" in v2. A strong learner reads the 410, switches to v2 and uses the new name.`,
    'For each error response the learner should note what it tells them to do: 400 fix the body, 401 send credentials, 404 wrong path or id, 405 check Allow, 409 the state forbids it, 410 move to the new version, 415 set Content-Type, 429 wait Retry-After seconds, 500 not your fault: report it with the requestId.',
  ].join('\n'),
});

const LIBRARY_BOOKS = [
  { id: 1, title: 'Small Gods', author: 'Terry Pratchett', year: 1992 },
  { id: 2, title: 'Things Fall Apart', author: 'Chinua Achebe', year: 1958 },
  { id: 3, title: 'Kindred', author: 'Octavia E. Butler', year: 1979 },
];

const BEARER = (token: string, how: string) => ({ kind: 'bearer' as const, token, how });

export const HTTP_CASES: readonly HttpCase[] = [
  httpCase({
    id: 'notes',
    tier: 1,
    title: 'Notes API',
    brief: 'A small notes service. Read notes, create one, and learn what the errors mean.',
    api: {
      title: 'Notes API',
      host: 'api.notes.test',
      auth: BEARER('demo-notes-token', 'Your practice token is demo-notes-token.'),
      authOn: 'writes',
      rename: { resource: 'notes', from: 'title', to: 'heading' },
      resources: [
        {
          name: 'notes',
          label: 'note',
          write: true,
          fields: [
            { name: 'title', type: 'string', required: true, max: 80 },
            { name: 'body', type: 'string', max: 2000 },
            { name: 'pinned', type: 'boolean' },
          ],
          defaults: { pinned: false },
          filters: ['pinned'],
          seed: [
            { id: 1, title: 'Shopping', body: 'Milk, bread', pinned: true },
            { id: 2, title: 'Ideas', body: 'A habit tracker', pinned: false },
            { id: 3, title: 'Reading', body: 'Two chapters', pinned: false },
          ],
        },
      ],
    },
    missions: [
      mission('list', 'List all notes', 'GET /v1/notes → 200', sent('GET', /^\/notes$/, 200)),
      mission('one', 'Open note 2', 'GET /v1/notes/2 → 200', sent('GET', /^\/notes\/2$/, 200)),
      mission(
        'create',
        'Create a note',
        'POST /v1/notes with a JSON body and the token → 201',
        sent('POST', /^\/notes$/, 201),
      ),
      mission(
        'readback',
        'Read back the note you created',
        'GET the id the 201 gave you',
        readBack('notes'),
      ),
      mission(
        'missing',
        'See what a missing note returns',
        'GET a note id that does not exist → 404',
        sent('GET', /^\/notes\/\d+$/, 404),
      ),
      mission(
        'noauth',
        'Create without the token',
        'POST with no Authorization header → 401',
        sent('POST', /^\/notes$/, 401),
      ),
    ],
  }),
  httpCase({
    id: 'weather',
    tier: 1,
    title: 'Weather API',
    brief: 'A forecast service with a key in the URL and rules about its parameters.',
    api: {
      title: 'Weather API',
      host: 'api.weather.test',
      auth: { kind: 'query', param: 'key', value: 'demo-weather-key' },
      authOn: 'all',
      rename: { resource: 'cities', from: 'country', to: 'countryCode' },
      resources: [
        {
          name: 'cities',
          label: 'city',
          write: false,
          fields: [
            { name: 'name', type: 'string' },
            { name: 'country', type: 'string' },
          ],
          seed: [
            { id: 1, name: 'London', country: 'GB' },
            { id: 2, name: 'Lagos', country: 'NG' },
            { id: 3, name: 'Tokyo', country: 'JP' },
            { id: 4, name: 'Lima', country: 'PE' },
          ],
        },
      ],
      routes: [
        {
          method: 'GET',
          path: '/forecast',
          doc: 'Forecast. ?city= (a city from /cities, required), ?days= 1 to 7 (default 1).',
          handle: ({ query: q }) => {
            const city = q.get('city');
            if (!city) return { status: 400, body: { error: 'city is required.' } };
            const known = ['london', 'lagos', 'tokyo', 'lima'];
            if (!known.includes(city.toLowerCase()))
              return {
                status: 404,
                body: { error: `No forecast for "${city}". See GET /cities.` },
              };
            const days = q.get('days') === null ? 1 : Number(q.get('days'));
            if (!Number.isInteger(days) || days < 1 || days > 7)
              return { status: 400, body: { error: 'days must be a whole number from 1 to 7.' } };
            const base = { london: 9, lagos: 31, tokyo: 12, lima: 22 }[city.toLowerCase()]!;
            return {
              status: 200,
              body: {
                city,
                days: Array.from({ length: days }, (_, i) => ({
                  date: `2026-12-${String(8 + i).padStart(2, '0')}`,
                  highC: base + (i % 3),
                  lowC: base - 6 + (i % 2),
                })),
              },
            };
          },
        },
      ],
    },
    missions: [
      mission(
        'cities',
        'List the cities',
        'GET /v1/cities with the key → 200',
        sent('GET', /^\/cities$/, 200),
      ),
      mission('three', 'Get a 3-day forecast', 'GET /v1/forecast?city=…&days=3 → 200', (log) =>
        log.some(
          ({ request, response }) =>
            pathOf(request) === '/forecast' &&
            response.status === 200 &&
            query(request, 'days') === '3',
        ),
      ),
      mission(
        'nocity',
        'Leave out the city',
        'GET /v1/forecast with no city → 400',
        sent('GET', /^\/forecast$/, 400),
      ),
      mission(
        'unknown',
        'Ask for a city it does not cover',
        'A city not in /cities → 404',
        sent('GET', /^\/forecast$/, 404),
      ),
      mission('nokey', 'Forget the key', 'Any request without ?key= → 401', sent(null, /.*/, 401)),
    ],
  }),
  httpCase({
    id: 'shop',
    tier: 1,
    title: 'Shop catalogue',
    brief: 'A public, read-only catalogue. Filter it, and find out what you are not allowed to do.',
    api: {
      title: 'Shop API',
      host: 'api.shop.test',
      auth: { kind: 'none' },
      authOn: 'none',
      rename: { resource: 'products', from: 'name', to: 'title' },
      resources: [
        {
          name: 'products',
          label: 'product',
          write: false,
          filters: ['category'],
          fields: [
            { name: 'name', type: 'string' },
            { name: 'price', type: 'number' },
            { name: 'category', type: 'string' },
          ],
          seed: [
            { id: 1, name: 'Notebook', price: 4.5, category: 'stationery' },
            { id: 2, name: 'Pocket guide to Git', price: 12, category: 'books' },
            { id: 3, name: 'Desk lamp', price: 30, category: 'home' },
            { id: 4, name: 'Clean Code', price: 28, category: 'books' },
          ],
        },
      ],
    },
    missions: [
      mission(
        'list',
        'List the products',
        'GET /v1/products → 200',
        sent('GET', /^\/products$/, 200),
      ),
      mission('filter', 'Show only books', 'GET /v1/products?category=books', (log) =>
        log.some(
          ({ request, response }) =>
            pathOf(request) === '/products' &&
            response.status === 200 &&
            query(request, 'category') === 'books',
        ),
      ),
      mission(
        'one',
        'Open one product',
        'GET /v1/products/{id} → 200',
        sent('GET', /^\/products\/\d+$/, 200),
      ),
      mission(
        'missing',
        'Ask for a product that does not exist',
        '→ 404',
        sent('GET', /^\/products\/\w+$/, 404),
      ),
      mission(
        'write',
        'Try to add a product',
        'POST /v1/products → 405; read the Allow header',
        sent('POST', /^\/products$/, 405),
      ),
    ],
  }),
  httpCase({
    id: 'todos',
    tier: 2,
    title: 'To-do API with rules',
    brief:
      'A to-do service that checks every field. Make it accept your data, change it and delete it.',
    api: {
      title: 'To-do API',
      host: 'api.todo.test',
      auth: BEARER('demo-todo-token', 'Your practice token is demo-todo-token.'),
      authOn: 'all',
      rename: { resource: 'todos', from: 'due', to: 'dueDate' },
      resources: [
        {
          name: 'todos',
          label: 'to-do',
          write: true,
          filters: ['done'],
          fields: [
            { name: 'title', type: 'string', required: true, max: 60 },
            { name: 'due', type: 'date', required: true },
            { name: 'done', type: 'boolean' },
          ],
          defaults: { done: false },
          seed: [
            { id: 1, title: 'Pay rent', due: '2026-12-31', done: false },
            { id: 2, title: 'Book dentist', due: '2026-12-15', done: true },
          ],
        },
      ],
    },
    missions: [
      mission(
        'create',
        'Create a to-do',
        'POST /v1/todos {title, due} → 201',
        sent('POST', /^\/todos$/, 201),
      ),
      mission(
        'invalid',
        'Get a 400 and read why',
        'Leave out a required field or send a bad date',
        sent('POST', /^\/todos$/, 400),
      ),
      mission(
        'media',
        'Send JSON without saying so',
        'POST without Content-Type: application/json → 415',
        sent(null, /^\/todos/, 415),
      ),
      mission(
        'done',
        'Mark a to-do done',
        'PATCH /v1/todos/{id} {"done": true} → 200',
        sent('PATCH', /^\/todos\/\d+$/, 200),
      ),
      mission(
        'delete',
        'Delete a to-do',
        'DELETE /v1/todos/{id} → 204',
        sent('DELETE', /^\/todos\/\d+$/, 204),
      ),
      mission('gone', 'Prove it is gone', 'GET the id you deleted → 404', (log) =>
        log.some(
          ({ request, response }, i) =>
            request.method === 'GET' &&
            response.status === 404 &&
            log
              .slice(0, i)
              .some(
                (e) =>
                  e.request.method === 'DELETE' &&
                  e.response.status === 204 &&
                  pathOf(e.request) === pathOf(request),
              ),
        ),
      ),
    ],
  }),
  httpCase({
    id: 'library',
    tier: 2,
    title: 'Library search with limits',
    brief:
      'A search API that limits how often you call it, and a reports endpoint that is broken on their side.',
    api: {
      title: 'Library API',
      host: 'api.library.test',
      auth: { kind: 'header', header: 'X-Api-Key', value: 'demo-library-key' },
      authOn: 'all',
      rateLimit: { path: '/search', max: 3 },
      brokenPath: '/reports',
      rename: { resource: 'books', from: 'author', to: 'writer' },
      resources: [
        {
          name: 'books',
          label: 'book',
          write: false,
          fields: [
            { name: 'title', type: 'string' },
            { name: 'author', type: 'string' },
            { name: 'year', type: 'number' },
          ],
          seed: LIBRARY_BOOKS,
        },
      ],
      routes: [
        {
          method: 'GET',
          path: '/search',
          doc: 'Search books by title or author: ?q=. Limited to 3 searches a minute.',
          handle: ({ query: q }) => {
            const term = (q.get('q') ?? '').toLowerCase();
            if (!term) return { status: 400, body: { error: 'q is required.' } };
            return {
              status: 200,
              body: {
                query: term,
                results: LIBRARY_BOOKS.filter((book) =>
                  `${book.title} ${book.author}`.toLowerCase().includes(term),
                ),
              },
            };
          },
        },
        {
          method: 'GET',
          path: '/reports',
          doc: 'Monthly borrowing report.',
          handle: () => ({ status: 200, body: {} }),
        },
      ],
    },
    missions: [
      mission(
        'search',
        'Search for a book',
        'GET /v1/search?q=… with X-Api-Key → 200',
        sent('GET', /^\/search$/, 200),
      ),
      mission(
        'limit',
        'Hit the rate limit',
        'Search again and again → 429',
        sent('GET', /^\/search$/, 429),
      ),
      mission(
        'wait',
        'Wait it out, then search again',
        'Read Retry-After, press Wait, search → 200',
        (log) =>
          log.some(
            ({ request, response }, i) =>
              pathOf(request) === '/search' &&
              response.status === 200 &&
              log
                .slice(0, i)
                .some((e) => pathOf(e.request) === '/search' && e.response.status === 429),
          ),
      ),
      mission(
        'broken',
        'Open the monthly report',
        'GET /v1/reports → 500: whose fault is it?',
        sent('GET', /^\/reports$/, 500),
      ),
      mission(
        'badkey',
        'Use a wrong key',
        'X-Api-Key with the wrong value → 401',
        sent(null, /.*/, 401),
      ),
    ],
  }),
  httpCase({
    id: 'club',
    tier: 2,
    title: 'Log in, then call the API',
    brief: 'This API gives you no token up front: you log in to get one, then send it.',
    api: {
      title: 'Club API',
      host: 'api.club.test',
      auth: BEARER('tok-club-7f3a', 'Get it from POST /login.'),
      authOn: 'all',
      rename: { resource: 'events', from: 'name', to: 'title' },
      resources: [
        {
          name: 'events',
          label: 'event',
          write: true,
          fields: [
            { name: 'name', type: 'string', required: true, max: 60 },
            { name: 'date', type: 'date', required: true },
          ],
          seed: [{ id: 1, name: 'Board games night', date: '2026-12-12' }],
        },
      ],
      routes: [
        {
          method: 'POST',
          path: '/login',
          open: true,
          doc: 'Body {"email", "password"}. Practice account: member@club.test with password club-practice. Returns a token.',
          handle: ({ json }) => {
            const body = (json ?? {}) as { email?: unknown; password?: unknown };
            if (typeof body.email !== 'string' || typeof body.password !== 'string')
              return { status: 400, body: { error: 'email and password are required.' } };
            if (body.email !== 'member@club.test' || body.password !== 'club-practice')
              return { status: 401, body: { error: 'Email or password is wrong.' } };
            return { status: 200, body: { token: 'tok-club-7f3a', expiresIn: 3600 } };
          },
        },
        {
          method: 'GET',
          path: '/me',
          doc: 'Your member profile.',
          handle: () => ({
            status: 200,
            body: { id: 7, email: 'member@club.test', name: 'Practice Member' },
          }),
        },
      ],
    },
    missions: [
      mission(
        'login',
        'Log in',
        'POST /v1/login with the practice account → 200 and a token',
        sent('POST', /^\/login$/, 200),
      ),
      mission(
        'me',
        'Fetch your profile with the token',
        'GET /v1/me with Authorization: Bearer <token> → 200',
        sent('GET', /^\/me$/, 200),
      ),
      mission(
        'nome',
        'Fetch your profile without it',
        'GET /v1/me with no token → 401',
        sent('GET', /^\/me$/, 401),
      ),
      mission('wrong', 'Log in with a wrong password', '→ 401', sent('POST', /^\/login$/, 401)),
      mission('event', 'Create an event', 'POST /v1/events → 201', sent('POST', /^\/events$/, 201)),
    ],
  }),
  httpCase({
    id: 'orders',
    tier: 3,
    title: 'Orders without duplicates',
    brief: 'Orders cost money. Retries must not create two, and shipped orders cannot change.',
    api: {
      title: 'Orders API',
      host: 'api.orders.test',
      auth: BEARER('demo-orders-token', 'Your practice token is demo-orders-token.'),
      authOn: 'all',
      idempotent: 'orders',
      rename: { resource: 'orders', from: 'qty', to: 'quantity' },
      resources: [
        {
          name: 'orders',
          label: 'order',
          write: true,
          filters: ['status'],
          fields: [
            { name: 'item', type: 'string', required: true, max: 60 },
            { name: 'qty', type: 'number', required: true, min: 1, max: 20 },
            { name: 'status', type: 'string', readOnly: true },
          ],
          defaults: { status: 'pending' },
          locked: {
            field: 'status',
            value: 'shipped',
            message: 'Order {id} has shipped and cannot be changed.',
          },
          seed: [
            { id: 1, item: 'Coffee beans', qty: 2, status: 'pending' },
            { id: 2, item: 'Grinder', qty: 1, status: 'shipped' },
          ],
        },
      ],
    },
    missions: [
      mission(
        'create',
        'Place an order with an Idempotency-Key',
        'POST /v1/orders with header Idempotency-Key: any-unique-text → 201',
        (log) =>
          log.some(
            ({ request, response }) =>
              request.method === 'POST' &&
              response.status === 201 &&
              request.headers.some((h) => /idempotency-key/i.test(h.name) && h.value.trim()),
          ),
      ),
      mission(
        'retry',
        'Retry it safely',
        'Send the same POST with the same key → 200, Idempotent-Replayed: true',
        (log) => log.some(({ response }) => response.headers['Idempotent-Replayed'] === 'true'),
      ),
      mission(
        'shipped',
        'Try to cancel the shipped order',
        'DELETE /v1/orders/2 → 409',
        sent('DELETE', /^\/orders\/\d+$/, 409),
      ),
      mission(
        'change',
        'Change the quantity of a pending order',
        'PATCH /v1/orders/{id} → 200',
        sent('PATCH', /^\/orders\/\d+$/, 200),
      ),
      mission(
        'readonly',
        'Try to set the status yourself',
        'Send "status" in a body → 400',
        (log) =>
          log.some(
            ({ request, response }) => response.status === 400 && /"status"/.test(request.body),
          ),
      ),
    ],
  }),
  httpCase({
    id: 'rooms',
    tier: 3,
    title: 'Room bookings',
    brief: 'Bookings have limits and clash rules. Find each rule by meeting it.',
    api: {
      title: 'Rooms API',
      host: 'api.rooms.test',
      auth: BEARER('demo-rooms-token', 'Your practice token is demo-rooms-token.'),
      authOn: 'writes',
      rename: { resource: 'bookings', from: 'room', to: 'roomId' },
      resources: [
        {
          name: 'bookings',
          label: 'booking',
          write: true,
          filters: ['room', 'date'],
          fields: [
            { name: 'room', type: 'string', required: true, max: 20 },
            { name: 'date', type: 'date', required: true },
            { name: 'guests', type: 'number', required: true, min: 1, max: 10 },
          ],
          unique: {
            fields: ['room', 'date'],
            message: 'That room is already booked on that date.',
          },
          seed: [
            { id: 1, room: 'Cedar', date: '2026-12-14', guests: 4 },
            { id: 2, room: 'Oak', date: '2026-12-14', guests: 8 },
          ],
        },
      ],
    },
    missions: [
      mission('list', 'See who has booked Cedar', 'GET /v1/bookings?room=Cedar → 200', (log) =>
        log.some(
          ({ request, response }) =>
            pathOf(request) === '/bookings' &&
            response.status === 200 &&
            query(request, 'room') === 'Cedar',
        ),
      ),
      mission(
        'book',
        'Book a free room and date',
        'POST /v1/bookings → 201',
        sent('POST', /^\/bookings$/, 201),
      ),
      mission(
        'clash',
        'Double-book a room',
        'Same room and date as an existing booking → 409',
        sent('POST', /^\/bookings$/, 409),
      ),
      mission('guests', 'Bring too many guests', 'guests over the limit → 400', (log) =>
        log.some(
          ({ response }) => response.status === 400 && /guests/.test(JSON.stringify(response.body)),
        ),
      ),
      mission(
        'cancel',
        'Cancel your booking',
        'DELETE /v1/bookings/{id} → 204',
        sent('DELETE', /^\/bookings\/\d+$/, 204),
      ),
    ],
  }),
];

/** The mission that arrives with the twist. */
export const V2_MISSION: HttpMission = mission(
  'v2',
  'Carry on in v2',
  'A successful request to /v2, using the renamed field where it applies',
  (log) =>
    log.some(({ request, response }) => {
      try {
        return (
          new URL(request.url.trim()).pathname.startsWith('/v2/') &&
          response.status >= 200 &&
          response.status < 300
        );
      } catch {
        return false;
      }
    }),
);

/**
 * Every mission in play, and whether it is done: the request log shows it, or it was `earned`
 * earlier (the log keeps only the latest requests).
 */
export const missionStatus = (
  item: HttpCase,
  log: readonly LogEntry[],
  twisted: boolean,
  earned: readonly unknown[] = [],
) => {
  const sent = sentRequests(log);
  const missions = twisted ? [...item.missions, V2_MISSION] : item.missions;
  return missions.map((mission) => ({
    mission,
    done: earned.includes(mission.id) || mission.done(sent),
  }));
};
