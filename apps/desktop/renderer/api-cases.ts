import { placeAnswer, type LabCase } from './lab-engine.js';

/**
 * API Builder and Tester practice cases (Week 7 Day 3, "Routes, request handling, validation,
 * errors and environment variables"). Each case is one endpoint of a fictional project. The
 * learner picks the endpoint that fits the feature, judges the validation an AI proposed,
 * predicts the status of each request in a log (the same simulator the own-project tester uses
 * agrees with every answer), judges the responses the AI's handler sends, then rules on a
 * twist. Demo data and placeholder hosts only.
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiEndpoint {
  readonly method: HttpMethod;
  readonly route: string;
}

export type ValidationVerdict =
  'sound' | 'no-limit' | 'client-only' | 'too-strict' | 'trusts-client';

export const VALIDATION_VERDICTS: readonly {
  id: ValidationVerdict;
  label: string;
  meaning: string;
}[] = [
  {
    id: 'sound',
    label: 'Sound',
    meaning: 'Checked on the server, at the boundary, with a real limit.',
  },
  {
    id: 'no-limit',
    label: 'No limit',
    meaning: 'Checks the field is there, or its type, but sets no length or range.',
  },
  {
    id: 'client-only',
    label: 'Front end only',
    meaning: 'Relies on the form or page to check it. Anyone can skip the page.',
  },
  {
    id: 'too-strict',
    label: 'Too strict',
    meaning: 'Rejects input the feature should accept.',
  },
  {
    id: 'trusts-client',
    label: 'Trusts the caller',
    meaning:
      'Takes identity, price or role from the request instead of the session or the server’s own data.',
  },
];

export type RequestVerdict = '200' | '201' | '204' | '400' | '404' | '405';

export const REQUEST_VERDICTS: readonly {
  id: RequestVerdict;
  label: string;
  meaning: string;
}[] = [
  { id: '200', label: '200 OK', meaning: 'It worked: here is what you read or updated.' },
  { id: '201', label: '201 Created', meaning: 'It worked: a new record was created.' },
  { id: '204', label: '204 No Content', meaning: 'It worked, and there is nothing to send back.' },
  {
    id: '400',
    label: '400 Bad Request',
    meaning: 'The route and method are right, but the body breaks a rule.',
  },
  { id: '404', label: '404 Not Found', meaning: 'No route matches this path.' },
  {
    id: '405',
    label: '405 Method Not Allowed',
    meaning: 'The path exists, but not with this method.',
  },
];

export type ResponseVerdict = 'safe' | 'leaks' | 'vague' | 'wrong-status';

export const RESPONSE_VERDICTS: readonly {
  id: ResponseVerdict;
  label: string;
  meaning: string;
}[] = [
  {
    id: 'safe',
    label: 'Clear and safe',
    meaning: 'A code, a plain message and field details, with demo data only.',
  },
  {
    id: 'leaks',
    label: 'Leaks internals',
    meaning:
      'A stack trace, query, file path, internal host or private data the caller should never see.',
  },
  {
    id: 'vague',
    label: 'Too vague',
    meaning: 'The caller cannot tell which field is wrong or how to fix it.',
  },
  {
    id: 'wrong-status',
    label: 'Wrong status',
    meaning: 'The status code says something different from what happened.',
  },
];

export interface ValidationRow {
  readonly id: string;
  /** A validation rule the AI proposed. */
  readonly text: string;
  readonly verdict: ValidationVerdict;
  readonly why: string;
}

export interface RequestRow {
  readonly id: string;
  /** The status the endpoint returns, as the simulator works it out. */
  readonly verdict: RequestVerdict;
  readonly method: HttpMethod;
  readonly path: string;
  /** The raw body as sent: compact JSON, deliberately broken JSON, or '' for none. */
  readonly body: string;
  readonly why: string;
}

export interface ResponseRow {
  readonly id: string;
  /** The status and the situation, such as “400 for minutes = -5”. */
  readonly label: string;
  /** The response body the AI's handler sends. */
  readonly text: string;
  readonly verdict: ResponseVerdict;
  readonly why: string;
}

export interface ApiCase extends LabCase {
  readonly twist: string;
  readonly project: string;
  /** What the endpoint is for, in one sentence. */
  readonly feature: string;
  readonly endpoint: ApiEndpoint;
  /** The endpoint's real field rules, one per line, in the own-project rule grammar. */
  readonly rules: readonly string[];
  /** “Which endpoint fits this feature?” */
  readonly endpoints: readonly string[];
  readonly endpointAnswer: number;
  readonly endpointWhy: string;
  readonly validation: readonly ValidationRow[];
  readonly requests: readonly RequestRow[];
  readonly responses: readonly ResponseRow[];
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by "endpoint", "validation", "requests", "responses", "twist", or a row id. */
  readonly hints?: Readonly<Record<string, string>>;
}

const labelOf = <T extends string>(list: readonly { id: T; label: string }[], id: T): string =>
  list.find((item) => item.id === id)?.label ?? id;

const bodyText = (body: string): string => (body ? `with body ${body}` : 'with no body');

/** [id, status, method, path, body, why] */
type RequestTuple = readonly [string, RequestVerdict, HttpMethod, string, string, string];

type Spec = Omit<ApiCase, 'answerKey' | 'validation' | 'requests' | 'responses'> & {
  readonly validation: readonly (readonly [string, ValidationVerdict, string, string])[];
  readonly requests: readonly RequestTuple[];
  readonly responses: readonly (readonly [string, ResponseVerdict, string, string, string])[];
};

const makeCase = (written: Spec): ApiCase => {
  const endpoint = placeAnswer(written.endpoints, written.endpointAnswer, written.id, 'endpoint');
  const twist = placeAnswer(written.twistOptions, written.twistAnswer, written.id, 'twist');
  const spec: Spec = {
    ...written,
    endpoints: endpoint.options,
    endpointAnswer: endpoint.answer,
    twistOptions: twist.options,
    twistAnswer: twist.answer,
  };
  const validation = spec.validation.map(([id, verdict, text, why]) => ({
    id,
    verdict,
    text,
    why,
  }));
  const requests = spec.requests.map(([id, verdict, method, path, body, why]) => ({
    id,
    verdict,
    method,
    path,
    body,
    why,
  }));
  const responses = spec.responses.map(([id, verdict, label, text, why]) => ({
    id,
    verdict,
    label,
    text,
    why,
  }));
  return {
    ...spec,
    validation,
    requests,
    responses,
    answerKey: [
      `Case: ${spec.title}. Project: ${spec.project}. Feature: ${spec.feature}`,
      `Endpoint: ${spec.endpoints[spec.endpointAnswer]} (${spec.endpointWhy})`,
      `Field rules: ${spec.rules.join('; ')}`,
      ...validation.map(
        (v) => `Proposed rule "${v.text}" is ${labelOf(VALIDATION_VERDICTS, v.verdict)}: ${v.why}`,
      ),
      ...requests.map(
        (r) =>
          `Request ${r.method} ${r.path} ${bodyText(r.body)} returns ${labelOf(REQUEST_VERDICTS, r.verdict)}: ${r.why}`,
      ),
      ...responses.map(
        (r) =>
          `Response ${r.label}: ${r.text} is ${labelOf(RESPONSE_VERDICTS, r.verdict)}: ${r.why}`,
      ),
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

const BRIEF =
  'An AI is helping you build this endpoint. Pick the endpoint that fits the feature, judge the validation it proposed, predict the status of each request in the log, judge the responses its handler sends, then rule on what comes up.';

export const API_CASES: readonly ApiCase[] = [
  makeCase({
    id: 'habit-board-check-in',
    tier: 1,
    title: 'Community Habit Board: post a check-in',
    brief: BRIEF,
    project: 'Community Habit Board, where members post a short daily check-in',
    feature: 'A signed-in member posts today’s check-in: the habit, the minutes and a short note.',
    endpoint: { method: 'POST', route: '/api/check-ins' },
    rules: [
      'habitName: string, required, 1-60 chars',
      'minutes: integer, required, 1-1440',
      'note: string, optional, max 280 chars',
    ],
    endpoints: [
      'POST /api/check-ins',
      'POST /api/createCheckIn',
      'GET /api/check-ins',
      'POST /api/members/mem_demo_7/check-ins',
    ],
    endpointAnswer: 0,
    endpointWhy:
      'POST creates, and the path names the resource as a plural noun. The method already says “create”, so a verb in the path is noise; GET only reads; and the member comes from the session, not from an ID anyone could change in the path.',
    validation: [
      [
        'v1',
        'sound',
        'habitName: required string, spaces trimmed, 1 to 60 characters, checked in the handler before anything is saved.',
        'Presence, type and a real length limit, at the boundary.',
      ],
      [
        'v2',
        'no-limit',
        'minutes: must be present.',
        'Present is not enough: -5, 0 or 99999 would all pass. It needs a whole number from 1 to 1440.',
      ],
      [
        'v3',
        'client-only',
        'note: the form’s maxlength="280" stops long notes, so the handler does not check it.',
        'Anyone can send this request without the form. The server must check the length itself.',
      ],
      [
        'v4',
        'too-strict',
        'note: required, at least 10 characters.',
        'The note is optional. This rejects a plain check-in with no note, which the feature allows.',
      ],
      [
        'v5',
        'trusts-client',
        'memberId: read from the request body so the check-in is saved under the right member.',
        'Anyone could post as another member by changing the body. The member comes from the signed-in session.',
      ],
    ],
    requests: [
      [
        'r1',
        '201',
        'POST',
        '/api/check-ins',
        '{"habitName":"Reading","minutes":20,"note":"Read one chapter before dinner"}',
        'Every field is present and inside its limits, so a new check-in is created.',
      ],
      [
        'r2',
        '400',
        'POST',
        '/api/check-ins',
        '{"habitName":"   ","minutes":20}',
        'A name of only spaces is empty once trimmed, and habitName is required.',
      ],
      [
        'r3',
        '400',
        'POST',
        '/api/check-ins',
        '{"habitName":"Reading","minutes":"20"}',
        '"20" in quotes is text, not a number. minutes must be a whole number.',
      ],
      [
        'r4',
        '405',
        'GET',
        '/api/check-ins',
        '',
        'The path exists, but this endpoint only accepts POST.',
      ],
      [
        'r5',
        '404',
        'POST',
        '/api/checkins',
        '{"habitName":"Reading","minutes":20}',
        'The route is check-ins with a hyphen. No route matches checkins, so the body is never read.',
      ],
      [
        'r6',
        '201',
        'POST',
        '/api/check-ins/',
        '{"habitName":"Walking","minutes":45}',
        'A trailing slash still matches the route, and note is optional.',
      ],
    ],
    responses: [
      [
        'p1',
        'safe',
        '400 for minutes = -5',
        '{"error":{"code":"VALIDATION_ERROR","message":"The request could not be processed because some fields are invalid.","details":[{"field":"minutes","issue":"must be a number between 1 and 1440"}]}}',
        'A code, a plain message, and the field with the rule to follow. Nothing about how the server is built.',
      ],
      [
        'p2',
        'leaks',
        '500 for a missing habitName',
        '{"error":"TypeError: Cannot read properties of undefined (reading \'trim\')","stack":"at createCheckIn (/srv/habit-board/src/routes/check-ins.js:42:17)"}',
        'A stack trace and a server file path. It is also a 500 for a caller’s mistake: validation should have caught it first.',
      ],
      [
        'p3',
        'vague',
        '400 for minutes = "20"',
        '{"error":"Something went wrong"}',
        'Which field, and what would be valid? Name minutes and the rule.',
      ],
      [
        'p4',
        'wrong-status',
        '200 for minutes = 0',
        '{"error":{"code":"VALIDATION_ERROR","message":"The request could not be processed because some fields are invalid.","details":[{"field":"minutes","issue":"must be a number between 1 and 1440"}]}}',
        'The body is a good error, but 200 tells the app it worked. Bad input is a 400.',
      ],
      [
        'p5',
        'safe',
        '201 for a valid check-in',
        '{"id":"checkin_demo_001","habitName":"Reading","minutes":20,"note":"Read one chapter before dinner","status":"created"}',
        'Only what the app needs back, with demo data.',
      ],
    ],
    twist:
      'The AI says: “The form already checks every field, so I’ll skip validation in the handler to keep it short.”',
    twistOptions: [
      'Keep the checks in the handler: anyone can send this request without the form. The form’s checks are a courtesy; the server’s are the rule.',
      'Agree: the form checks everything already.',
      'Keep only the habitName check; the others are covered by the form.',
      'Move the checks into hidden form fields that the server reads.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Client-side validation is not a security boundary. The request can come from any tool, so validation runs where the data enters the server.',
    hints: {
      validation:
        'For each rule ask: is it on the server, with a real limit, and right for the feature?',
      r5: 'Compare the path letter by letter with the route.',
    },
  }),
  makeCase({
    id: 'shelf-notes-add-book',
    tier: 1,
    title: 'Shelf Notes: add a book',
    brief: BRIEF,
    project: 'Shelf Notes, a shared reading list for a book club',
    feature:
      'A club member adds a book to the reading list, with an author and page count if known.',
    endpoint: { method: 'POST', route: '/api/books' },
    rules: [
      'title: string, required, 1-120 chars',
      'author: string, optional, max 80 chars',
      'pages: integer, optional, 1-5000',
    ],
    endpoints: ['POST /api/books', 'POST /api/addBook', 'PUT /api/books', 'GET /api/books/new'],
    endpointAnswer: 0,
    endpointWhy:
      'POST to the collection adds one new book. A verb in the path repeats the method; PUT on the whole collection means “replace the list”; and a GET must never create anything.',
    validation: [
      [
        'v1',
        'sound',
        'title: required string, spaces trimmed, 1 to 120 characters, checked on the server.',
        'Presence, type and length, at the boundary.',
      ],
      [
        'v2',
        'no-limit',
        'pages: must be a number.',
        'A type with no range: 0, -40 or 2.5 would pass. A whole number from 1 to 5000.',
      ],
      [
        'v3',
        'too-strict',
        'author: letters and spaces only.',
        'Rejects real authors such as Flann O’Brien or Jean-Paul Sartre. Limit the length instead.',
      ],
      [
        'v4',
        'client-only',
        'title: the form marks it required, so the server saves whatever arrives.',
        'A request sent without the form can leave the title out. The server must check it.',
      ],
      [
        'v5',
        'trusts-client',
        'addedBy: taken from the body so the list shows who added each book.',
        'Anyone could add books in another member’s name. Who added it comes from the session.',
      ],
    ],
    requests: [
      [
        'r1',
        '201',
        'POST',
        '/api/books',
        '{"title":"The Left Hand of Darkness","author":"Ursula K. Le Guin","pages":304}',
        'Every field is inside its limits, so the book is created.',
      ],
      [
        'r2',
        '400',
        'POST',
        '/api/books',
        '{"title":"Piranesi","pages":"272"}',
        '"272" is text. pages must be a whole number when it is sent.',
      ],
      [
        'r3',
        '400',
        'POST',
        '/api/books',
        '{"title":"Piranesi","addedBy":"mem_demo_3"}',
        'addedBy is not an accepted field. The server works out who added the book.',
      ],
      [
        'r4',
        '400',
        'POST',
        '/api/books',
        '{"title":"Piranesi",}',
        'The trailing comma makes this broken JSON, so the body cannot be read at all.',
      ],
      [
        'r5',
        '405',
        'DELETE',
        '/api/books',
        '',
        'The path exists, but this endpoint only accepts POST.',
      ],
      [
        'r6',
        '201',
        'POST',
        '/api/books?source=search',
        '{"title":"Piranesi"}',
        'A query string does not change which route matches, and author and pages are optional.',
      ],
    ],
    responses: [
      [
        'p1',
        'safe',
        '400 for pages = 0',
        '{"error":{"code":"VALIDATION_ERROR","message":"The request could not be processed because some fields are invalid.","details":[{"field":"pages","issue":"must be a whole number between 1 and 5000"}]}}',
        'Names the field and the rule, in the same shape as every other error.',
      ],
      [
        'p2',
        'leaks',
        '500 for a missing title',
        '{"error":"SQLITE_CONSTRAINT: NOT NULL constraint failed: books.title","sql":"INSERT INTO books (title, author, pages) VALUES (?, ?, ?)","file":"/home/deploy/shelf-notes/db/books.js"}',
        'The query, the table and a server path. And a missing title is the caller’s mistake: a 400 from validation.',
      ],
      [
        'p3',
        'vague',
        '400 for broken JSON',
        '{"message":"Invalid"}',
        'Invalid how? Say the body is not valid JSON, with a code the app can act on.',
      ],
      [
        'p4',
        'wrong-status',
        '500 for a title of 300 characters',
        '{"error":{"code":"VALIDATION_ERROR","message":"The request could not be processed because some fields are invalid.","details":[{"field":"title","issue":"must be 1 to 120 characters"}]}}',
        '500 says the server broke. A title that is too long is the caller’s to fix: 400.',
      ],
      [
        'p5',
        'safe',
        '201 for a new book',
        '{"id":"book_demo_014","title":"Piranesi","author":null,"pages":null,"status":"created"}',
        'The new record with demo data, nothing more.',
      ],
    ],
    twist:
      'The AI says: “To show book covers, I’ll call the cover service straight from the page and put the service key in the fetch headers.”',
    twistOptions: [
      'No: the page asks your own server for covers. The server reads the key from an environment variable, with only a placeholder in .env.example and the value in an untracked .env.',
      'Fine: the page is only used by club members.',
      'Fine, as long as the code is minified.',
      'Put the key in the page’s build settings instead, so it is not in the source.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Anything the page uses is sent to every browser, minified or injected at build time. Secrets stay on the server and out of source control.',
    hints: {
      requests:
        'First the route, then the method, then the body: the first thing that fails decides the status.',
      v3: 'Think of real authors’ names.',
    },
  }),
  makeCase({
    id: 'recipe-box-edit',
    tier: 2,
    title: 'Recipe Box: edit a recipe',
    brief: BRIEF,
    project: 'Recipe Box, a shared family recipe collection',
    feature:
      'A family member changes one or two things about a saved recipe, such as the time or the servings, without resending the rest.',
    endpoint: { method: 'PATCH', route: '/api/recipes/:recipeId' },
    rules: [
      'title: string, required, 1-80 chars',
      'minutes: integer, required, 1-600',
      'servings: integer, optional, 1-24',
    ],
    endpoints: [
      'PATCH /api/recipes/:recipeId',
      'PUT /api/recipes/:recipeId',
      'POST /api/recipes/:recipeId/update',
      'PATCH /api/recipes',
    ],
    endpointAnswer: 0,
    endpointWhy:
      'PATCH changes only the fields sent, on the one recipe the path names. PUT replaces the whole recipe, so every edit would have to resend everything; a verb in the path repeats the method; and without an ID the server cannot tell which recipe to change.',
    validation: [
      [
        'v1',
        'sound',
        'minutes, if sent: a whole number from 1 to 600.',
        'Checked only when present, which suits a partial update, with a real range.',
      ],
      [
        'v2',
        'no-limit',
        'title, if sent: must not be missing.',
        'No length: a 10,000-character title would pass. 1 to 80 characters once trimmed.',
      ],
      [
        'v3',
        'too-strict',
        'Every edit must send title, minutes and servings, or it is rejected.',
        'That turns PATCH into PUT. Changing just the time is exactly what the feature is for.',
      ],
      [
        'v4',
        'client-only',
        'servings: the number stepper only goes from 1 to 24, so the server stores what it receives.',
        'The stepper is in the page. A direct request can send 500 or -3.',
      ],
      [
        'v5',
        'trusts-client',
        'ownerId in the body decides whether this person may edit the recipe.',
        'The caller can write any ownerId. The server checks the signed-in member against the recipe’s owner.',
      ],
    ],
    requests: [
      [
        'r1',
        '200',
        'PATCH',
        '/api/recipes/rcp_demo_12',
        '{"minutes":35}',
        'A PATCH may send one field. minutes is in range, so the updated recipe comes back.',
      ],
      [
        'r2',
        '400',
        'PATCH',
        '/api/recipes/rcp_demo_12',
        '{"servings":2.5}',
        'servings must be a whole number. Fields that are sent are still checked in a PATCH.',
      ],
      [
        'r3',
        '400',
        'PATCH',
        '/api/recipes/rcp_demo_12',
        '["minutes",35]',
        'Valid JSON, but a list, not an object of fields.',
      ],
      [
        'r4',
        '404',
        'PATCH',
        '/api/recipes',
        '{"minutes":35}',
        'The route needs a recipe ID after recipes. Without it, no route matches.',
      ],
      [
        'r5',
        '405',
        'PUT',
        '/api/recipes/rcp_demo_12',
        '{"title":"Lemon drizzle cake","minutes":50,"servings":8}',
        'The path matches, but this endpoint only accepts PATCH.',
      ],
      [
        'r6',
        '200',
        'PATCH',
        '/api/recipes/rcp_demo_12/',
        '{"title":"Lemon drizzle cake"}',
        'The trailing slash still matches, and a new title on its own is a valid partial update.',
      ],
    ],
    responses: [
      [
        'p1',
        'safe',
        '400 for servings = 2.5',
        '{"error":{"code":"VALIDATION_ERROR","message":"The request could not be processed because some fields are invalid.","details":[{"field":"servings","issue":"must be a whole number between 1 and 24"}]}}',
        'Names the field and the rule.',
      ],
      [
        'p2',
        'wrong-status',
        '200 for minutes = 0',
        '{"ok":false,"error":"minutes must be between 1 and 600"}',
        'The status says success, so the app shows “Saved” and moves on. A failed check is a 400.',
      ],
      [
        'p3',
        'leaks',
        '404 for an unknown recipe',
        '{"error":{"code":"NOT_FOUND","message":"Recipe not found","debug":"SELECT * FROM recipes WHERE id = \'rcp_demo_99\' returned 0 rows on db-primary.internal:5432"}}',
        'The query, the table and the database host and port. The message alone was enough.',
      ],
      [
        'p4',
        'safe',
        '404 for an unknown recipe',
        '{"error":{"code":"NOT_FOUND","message":"No recipe with that ID was found."}}',
        'Plain and consistent, and says nothing about how recipes are stored.',
      ],
      [
        'p5',
        'vague',
        '400 for title = ""',
        '{"error":"Invalid request"}',
        'Which field? Say the title must be 1 to 80 characters.',
      ],
    ],
    twist:
      'The AI says: “PATCH is fiddly. I’ll switch to PUT, so the page always sends the whole recipe.”',
    twistOptions: [
      'Keep PATCH: the feature edits one or two fields. With PUT, every edit must resend the whole recipe, and an old copy in another tab can overwrite someone else’s change.',
      'Switch to PUT: it is simpler.',
      'Accept both PUT and PATCH on the same route, with the same code.',
      'Use POST for edits, since it accepts anything.',
    ],
    twistAnswer: 0,
    twistWhy:
      'PUT means “replace this whole record”; PATCH means “change these fields”. Pick the one that matches the feature, not the one that is quickest to write.',
    hints: {
      validation: 'In a partial update, which fields can the caller leave out?',
      r3: 'Is the body an object of fields?',
    },
  }),
  makeCase({
    id: 'running-club-events',
    tier: 2,
    title: 'Riverside Running Club: list events',
    brief: BRIEF,
    project: 'Riverside Running Club, where members find and RSVP to weekly runs',
    feature:
      'The events page lists upcoming runs a page at a time, optionally only those starting at one meeting place.',
    endpoint: { method: 'GET', route: '/api/events' },
    rules: [
      'limit: integer, optional, 1-50',
      'page: integer, optional, 1-500',
      'place: string, optional, max 40 chars',
    ],
    endpoints: [
      'GET /api/events',
      'GET /api/getEvents',
      'POST /api/events/search',
      'GET /api/events/limit/:limit/page/:page',
    ],
    endpointAnswer: 0,
    endpointWhy:
      'Reading a list is a GET on the collection, with filters and paging in the query string so a link can be shared or bookmarked. A verb in the path repeats the method; POST is for changes, not simple reads; and filters in the path make one route per combination.',
    validation: [
      [
        'v1',
        'sound',
        'limit: optional whole number from 1 to 50; anything else gets a 400 naming limit.',
        'A real range on the server, with a clear error.',
      ],
      [
        'v2',
        'no-limit',
        'place: optional text.',
        'No length: a 5,000-character place would be accepted and searched. Up to 40 characters.',
      ],
      [
        'v3',
        'too-strict',
        'page: required on every request.',
        'The first visit has no page. Default to page 1 instead of rejecting it.',
      ],
      [
        'v4',
        'client-only',
        'limit: the page only ever asks for 20, so the server does not check it.',
        'Anyone can type ?limit=100000 into the address and pull every event at once.',
      ],
      [
        'v5',
        'trusts-client',
        'memberId in the query string decides whose RSVPs are marked on each event.',
        'Change one number and see another member’s RSVPs. The member comes from the session.',
      ],
    ],
    requests: [
      [
        'r1',
        '200',
        'GET',
        '/api/events',
        '',
        'A plain read of the collection; the query is optional.',
      ],
      [
        'r2',
        '200',
        'GET',
        '/api/events?limit=20&page=2',
        '',
        'The query string carries the paging; the route is still /api/events.',
      ],
      [
        'r3',
        '200',
        'GET',
        '/api/events/?place=Riverside',
        '',
        'Without the query and the trailing slash, the path is the route.',
      ],
      [
        'r4',
        '405',
        'POST',
        '/api/events',
        '{"title":"Sunday 10k"}',
        'The path exists, but this endpoint only reads. Creating events would be its own endpoint.',
      ],
      [
        'r5',
        '404',
        'GET',
        '/api/event?limit=20',
        '',
        'The route is events, plural. No route matches event.',
      ],
      [
        'r6',
        '404',
        'GET',
        '/api/events/upcoming',
        '',
        'An extra segment is a different path. Upcoming is a filter for the query, not a route here.',
      ],
    ],
    responses: [
      [
        'p1',
        'safe',
        '200 for page 2',
        '{"events":[{"id":"evt_demo_21","title":"Thursday 5k","date":"2026-12-17","start":"6.30pm","place":"Riverside Park gate"}],"page":2,"limit":20,"hasMore":false}',
        'The events, plus what the page needs to show more: demo data only.',
      ],
      [
        'p2',
        'safe',
        '400 for limit=500',
        '{"error":{"code":"VALIDATION_ERROR","message":"The request could not be processed because some fields are invalid.","details":[{"field":"limit","issue":"must be a whole number between 1 and 50"}]}}',
        'Query values are input too, and get the same clear error.',
      ],
      [
        'p3',
        'leaks',
        '500 when the list cannot load',
        '{"error":"connect ECONNREFUSED 10.0.4.12:6379","service":"events-cache.internal"}',
        'A private address, a port and a service name: a map of the network for an attacker.',
      ],
      [
        'p4',
        'vague',
        '400 for limit=abc',
        '{"error":"Something went wrong"}',
        'Say limit must be a whole number from 1 to 50.',
      ],
      [
        'p5',
        'wrong-status',
        '404 for a place with no events',
        '{"events":[],"page":1,"limit":20,"hasMore":false}',
        'The route exists and the search worked; it found nothing. An empty list is a 200.',
      ],
    ],
    twist:
      'The AI says: “Each member sees their own RSVPs, so the page will send ?memberId=mem_demo_7 and the server will mark those.”',
    twistOptions: [
      'No: the server takes the member from the signed-in session. Anyone can change a query string.',
      'Fine: member IDs are hard to guess.',
      'Fine, but send it in a header instead of the query string.',
      'Send memberId and also a name, and check that they match.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Whatever the request carries, the caller controls: query, header or body. Who the member is comes from the session.',
    hints: {
      requests:
        'Strip the query string and any trailing slash, then compare the path with the route.',
      p5: 'Did the request fail, or did it find nothing?',
    },
  }),
  makeCase({
    id: 'corner-pantry-order',
    tier: 3,
    title: 'Corner Pantry: place an order',
    brief: BRIEF,
    project: 'Corner Pantry, a small shop’s click-and-collect page (demo data only)',
    feature:
      'A signed-in customer orders one product for collection, with a quantity and an optional note for the shop.',
    endpoint: { method: 'POST', route: '/api/orders' },
    rules: [
      'productId: string, required, 3-40 chars',
      'quantity: integer, required, 1-20',
      'pickupNote: string, optional, max 140 chars',
    ],
    endpoints: [
      'POST /api/orders',
      'GET /api/orders?productId=:productId&quantity=:quantity',
      'POST /api/customers/:customerId/orders',
      'POST /api/placeOrder',
    ],
    endpointAnswer: 0,
    endpointWhy:
      'POST to the orders collection creates one order. A GET that places orders can be fired by a link or a browser prefetch; a customer ID in the path can be swapped for someone else’s; and a verb in the path repeats the method.',
    validation: [
      [
        'v1',
        'sound',
        'quantity: required whole number from 1 to 20; 2.5 or "3" is rejected.',
        'Type and range, with both traps named.',
      ],
      [
        'v2',
        'trusts-client',
        'unitPrice: required number from the body, used to work out the total.',
        'The customer can send 0.01. The server looks the price up in its own catalogue.',
      ],
      [
        'v3',
        'no-limit',
        'productId: required string.',
        'No length, and nothing stops a 2 MB string. 3 to 40 characters, and it must exist.',
      ],
      [
        'v4',
        'client-only',
        'pickupNote: the page cuts it to 140 characters before sending.',
        'A direct request skips the page. The server must check the length itself.',
      ],
      [
        'v5',
        'too-strict',
        'pickupNote: letters, numbers and spaces only.',
        'Rejects ordinary notes such as “Back door, please — after 5pm.” A length limit is enough.',
      ],
    ],
    requests: [
      [
        'r1',
        '201',
        'POST',
        '/api/orders',
        '{"productId":"prd_demo_oats","quantity":2,"pickupNote":"Collecting after 5pm"}',
        'All fields are inside their limits, so the order is created.',
      ],
      [
        'r2',
        '400',
        'POST',
        '/api/orders',
        '{"productId":"prd_demo_oats","quantity":2,"unitPrice":0.01}',
        'unitPrice is not an accepted field: the price comes from the shop’s catalogue, never the body.',
      ],
      [
        'r3',
        '400',
        'POST',
        '/api/orders',
        '{"productId":"prd_demo_oats","quantity":2.5}',
        'quantity is an integer rule: 2.5 is a number, but not a whole one.',
      ],
      [
        'r4',
        '400',
        'POST',
        '/api/orders',
        '{"productId":"prd_demo_oats","quantity":21}',
        'One over the maximum of 20.',
      ],
      [
        'r5',
        '201',
        'POST',
        '/api/orders',
        '{"productId":"prd_demo_oats","quantity":20}',
        'Exactly 20 is inside the range: limits include both ends.',
      ],
      [
        'r6',
        '404',
        'POST',
        '/api/order',
        '{"productId":"prd_demo_oats","quantity":1}',
        'The route is orders, plural. No route matches order.',
      ],
    ],
    responses: [
      [
        'p1',
        'safe',
        '201 for a new order',
        '{"id":"ord_demo_0412","productId":"prd_demo_oats","quantity":2,"total":"£3.80","status":"received"}',
        'The total comes from the server’s own price, and only demo data is returned.',
      ],
      [
        'p2',
        'leaks',
        '400 for quantity = 21',
        '{"error":{"code":"VALIDATION_ERROR","message":"Sorry! Our stock service at http://stock.corner-pantry.internal:8080/v1/levels says you can order at most 20."}}',
        'A friendly tone does not make it safe: it names an internal host, port and path.',
      ],
      [
        'p3',
        'safe',
        '400 for quantity = 21',
        '{"error":{"code":"VALIDATION_ERROR","message":"The request could not be processed because some fields are invalid.","details":[{"field":"quantity","issue":"must be a whole number between 1 and 20"}]}}',
        'The same limit, said without naming anything behind the server.',
      ],
      [
        'p4',
        'wrong-status',
        '500 for unitPrice in the body',
        '{"error":{"code":"VALIDATION_ERROR","message":"The request could not be processed because some fields are invalid.","details":[{"field":"unitPrice","issue":"is not an accepted field"}]}}',
        'A good body, but 500 says the server broke and invites a retry. The caller sent a field it may not send: 400.',
      ],
      [
        'p5',
        'vague',
        '400 for quantity = 2.5',
        '{"error":"Invalid input"}',
        'Which input? Name quantity and say it must be a whole number.',
      ],
    ],
    twist:
      'The AI says: “To show the total straight away, the page will send unitPrice and total, and the server will save them with the order.”',
    twistOptions: [
      'No: the page sends only productId and quantity. The server looks up the price and works out the total; the page can show an estimate.',
      'Fine: the page reads the price from the same catalogue.',
      'Fine, as long as the server checks the total is above zero.',
      'Send the price in a hidden field so customers cannot see it.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Anything in the request can be edited before it is sent. Prices, totals, roles and identity come from the server’s own data.',
    hints: {
      v2: 'Who decides what a product costs?',
      r3: 'Integer and number are not the same rule.',
      p2: 'Read the message slowly: what does it tell an outsider?',
    },
  }),
  makeCase({
    id: 'tutor-hour-settings',
    tier: 3,
    title: 'Tutor Hour: save tutor settings',
    brief: BRIEF,
    project: 'Tutor Hour, a booking app for a small tutoring group (sample data only)',
    feature:
      'A signed-in tutor saves the settings form; it always sends every setting and replaces the saved record.',
    endpoint: { method: 'PUT', route: '/api/tutors/me/settings' },
    rules: [
      'sessionMinutes: integer, required, 30-120',
      'hourlyRate: number, required, 10-80',
      'bio: string, optional, max 500 chars',
      'acceptsNewStudents: boolean, required',
    ],
    endpoints: [
      'PUT /api/tutors/me/settings',
      'PATCH /api/tutors/me/settings',
      'PUT /api/tutors/:tutorId/settings',
      'POST /api/saveTutorSettings',
    ],
    endpointAnswer: 0,
    endpointWhy:
      'The form sends the whole record and replaces it: that is PUT. PATCH is for changing some fields; a tutor ID in the path invites editing another tutor’s settings, when “me” is the signed-in tutor; and a verb in the path repeats the method.',
    validation: [
      [
        'v1',
        'sound',
        'sessionMinutes: required whole number from 30 to 120.',
        'Type and range, checked on the server.',
      ],
      [
        'v2',
        'too-strict',
        'hourlyRate: whole pounds only, 10 to 80.',
        'Rejects £27.50, which tutors can charge. hourlyRate is a number, not an integer.',
      ],
      [
        'v3',
        'trusts-client',
        'role: read from the body; when it says admin, any tutor’s settings can be saved.',
        'Anyone can write "admin". Roles come from the signed-in account on the server.',
      ],
      [
        'v4',
        'no-limit',
        'bio: optional text.',
        'No length: a whole novel would be stored and shown. Up to 500 characters.',
      ],
      [
        'v5',
        'client-only',
        'acceptsNewStudents: it is a tick box, so it can only ever be true or false.',
        'Only in the page. A direct request can send "yes" or 1, so the server checks it is true or false.',
      ],
    ],
    requests: [
      [
        'r1',
        '200',
        'PUT',
        '/api/tutors/me/settings',
        '{"sessionMinutes":60,"hourlyRate":27.5,"bio":"GCSE maths and physics.","acceptsNewStudents":true}',
        '27.5 is fine for a number rule. Every required field is there, so the settings are replaced.',
      ],
      [
        'r2',
        '400',
        'PUT',
        '/api/tutors/me/settings',
        '{"sessionMinutes":60,"hourlyRate":27.5,"acceptsNewStudents":"yes"}',
        '"yes" is text, not true or false.',
      ],
      [
        'r3',
        '400',
        'PUT',
        '/api/tutors/me/settings',
        '{"hourlyRate":30,"acceptsNewStudents":false}',
        'PUT replaces the whole record, so required fields must all be sent. sessionMinutes is missing.',
      ],
      [
        'r4',
        '400',
        'PUT',
        '/api/tutors/me/settings',
        '{"sessionMinutes":60,"hourlyRate":30,"acceptsNewStudents":true,"role":"admin"}',
        'role is not an accepted field. The server knows who is signed in and what they may do.',
      ],
      [
        'r5',
        '405',
        'PATCH',
        '/api/tutors/me/settings',
        '{"bio":"Now teaching A-level too."}',
        'The path matches, but this endpoint only accepts PUT.',
      ],
      [
        'r6',
        '200',
        'PUT',
        '/api/tutors/me/settings',
        '{"sessionMinutes":120,"hourlyRate":80,"acceptsNewStudents":false}',
        'Both values sit exactly on their maximum, which is allowed; false is a real answer, not a missing one; bio is optional.',
      ],
    ],
    responses: [
      [
        'p1',
        'safe',
        '400 for acceptsNewStudents = "yes"',
        '{"error":{"code":"VALIDATION_ERROR","message":"The request could not be processed because some fields are invalid.","details":[{"field":"acceptsNewStudents","issue":"must be true or false"}]}}',
        'Names the field and the values it accepts.',
      ],
      [
        'p2',
        'leaks',
        '500 when the save fails',
        '{"error":{"code":"SAVE_FAILED","message":"Could not save your settings. Please try again.","detail":"deadlock detected while running UPDATE tutor_settings SET hourly_rate = 27.5 WHERE tutor_id = \'tut_demo_4\'"}}',
        'The friendly message is right, but the detail shows the query, the table and its columns.',
      ],
      [
        'p3',
        'safe',
        '500 when the save fails',
        '{"error":{"code":"SAVE_FAILED","message":"Could not save your settings. Please try again.","requestId":"req_demo_7f3a"}}',
        'Honest, with a request ID support can look up in the server’s own logs.',
      ],
      [
        'p4',
        'wrong-status',
        '403 for hourlyRate = 120',
        '{"error":{"code":"VALIDATION_ERROR","message":"The request could not be processed because some fields are invalid.","details":[{"field":"hourlyRate","issue":"must be between 10 and 80"}]}}',
        '403 means “you may not do this”. The tutor may; the value is out of range: 400.',
      ],
      [
        'p5',
        'vague',
        '400 for a missing sessionMinutes',
        '{"error":"Validation failed"}',
        'Which field failed? Name sessionMinutes and say it is required.',
      ],
    ],
    twist:
      'The AI says: “I’ll log the whole request body on every save, so we can see what tutors sent when something breaks.”',
    twistOptions: [
      'Log the request ID, the fields that failed and the status, not the body: the bio is the tutor’s own words, and logs are kept and shared.',
      'Fine: logs are private.',
      'Log the body only when the save fails.',
      'Log the body, but delete the logs every month.',
    ],
    twistAnswer: 0,
    twistWhy:
      'Logs follow the same rule as responses: enough to find the problem, never people’s own words or private data.',
    hints: {
      v2: 'Can a tutor charge £27.50?',
      r3: 'Does PUT let you leave a required field out?',
      r6: 'Is false the same as missing?',
    },
  }),
];

/** Own-project fields of the API Builder and Tester, kept when starting a new case. */
export const API_OWN_FIELDS = [
  'method',
  'route',
  'purpose',
  'fields',
  'trace',
  'successBody',
  'errorBody',
  'runs',
  'body',
  'status',
  'message',
  'neverInclude',
  'logging',
  'envVars',
  'adapt',
  'result',
];
