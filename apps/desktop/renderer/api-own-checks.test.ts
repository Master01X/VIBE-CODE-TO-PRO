import { describe, expect, it } from 'vitest';
import { stagesReady } from './own-flows.js';
import {
  API_FIELDS,
  API_STAGES,
  apiFlow,
  apiResult,
  errorLeakReason,
  fieldRuleProblem,
  parseFieldRules,
  recordRun,
  simulateRequest,
  testRuns,
  type TestRun,
} from './api-own-checks.js';

const ENDPOINT = { method: 'POST', route: '/api/check-ins' };
const RULES = [
  'habitName: string, required, 1-60 chars',
  'minutes: integer, required, 1-1440',
  'note: string, optional, max 280 chars',
].join('\n');

const LESSON_ERROR = {
  error: {
    code: 'VALIDATION_ERROR',
    message: 'The request could not be processed because some fields are invalid.',
    details: [{ field: 'minutes', issue: 'must be a number between 1 and 1440' }],
  },
};
const LESSON_SUCCESS = {
  id: 'checkin_demo_001',
  habitName: 'Reading',
  minutes: 20,
  note: 'Read one chapter before dinner',
  status: 'created',
};

const send = (method: string, path: string, body: string, rules = RULES) =>
  simulateRequest(ENDPOINT, rules, { method, path, body });

const run = (method: string, path: string, body: string): TestRun => ({
  method,
  path,
  body,
  status: send(method, path, body).status,
});

const RUNS = [
  run('POST', '/api/check-ins', '{"habitName":"Reading","minutes":20}'),
  run('POST', '/api/check-ins', '{"habitName":"Reading","minutes":-5}'),
  run('POST', '/api/check-ins', '{"habitName": "Reading",'),
  run('GET', '/api/check-ins', ''),
].reduce<string | undefined>((raw, item) => recordRun(raw, item), undefined);

const GOOD = {
  method: 'POST',
  route: '/api/check-ins',
  purpose: 'Accept one daily check-in from a signed-in member and return the saved record.',
  fields: RULES,
  trace: [
    '1. The member submits the check-in form; the client sends POST /api/check-ins with JSON.',
    '2. The backend matches the method and path to its handler, or answers 404.',
    '3. The handler reads the body and its settings from environment variables.',
    '4. Boundary: validation checks presence, type, range and length before any storage code.',
    '5. On failure it stops and returns 400 naming the field. Nothing is stored.',
    '6. On success the handler saves the check-in and gets an id back.',
    '7. It returns 201 with the id, the three fields and the word created.',
    '8. The client shows a confirmation and clears the form.',
  ].join('\n'),
  successBody: JSON.stringify(LESSON_SUCCESS, null, 2),
  errorBody: JSON.stringify(LESSON_ERROR, null, 2),
  runs: RUNS!,
  neverInclude: [
    '- Stack traces or raw exception text',
    '- Secret values and environment variable contents',
    '- Internal file paths, table names or private hostnames',
    '- Another member’s check-in data',
  ].join('\n'),
  logging:
    'Log the request id, the field that failed and the status code. Do not log the note text: it is the member’s own words.',
  envVars: [
    '# .env stays untracked and listed in .gitignore; only .env.example is committed',
    'APP_PORT=3000',
    'HABIT_BOARD_API_BASE_URL=https://api.example.com',
    'HABIT_BOARD_API_KEY=YOUR_HABIT_BOARD_API_KEY_HERE',
  ].join('\n'),
  adapt:
    'Route syntax, the validation helper and the error middleware follow the project’s existing backend (to confirm).',
};

const warns = (session: Record<string, string>) =>
  apiFlow(session)
    .checks.filter((check) => check.state === 'warn')
    .map((check) => check.id);

const hint = (session: Record<string, string>, id: string) =>
  apiFlow(session).checks.find((check) => check.id === id)?.hint ?? '';

const OLD = {
  method: 'POST',
  route: '/habits',
  body: '{"name":"Read"}',
  status: '201',
  message: 'Habit would be created in this practice scenario. No data was stored.',
  result: 'POST /habits\nStatus 201',
};

describe('API Builder own flow', () => {
  it('has eight stages; every stage but the final check edits a saved field', () => {
    expect(API_STAGES.map((stage) => stage.id)).toEqual([
      'endpoint',
      'fields',
      'trace',
      'responses',
      'test',
      'safety',
      'config',
      'confirm',
    ]);
    for (const stage of API_STAGES.filter((item) => item.id !== 'confirm'))
      expect(API_FIELDS[stage.id]).toBeTruthy();
    expect(API_FIELDS.confirm).toBeUndefined();
  });

  it('starts with every check to do', () => {
    const flow = apiFlow({});
    expect(flow.checks.every((check) => check.state === 'todo')).toBe(true);
    expect(stagesReady(flow)).toBe(0);
  });

  it('readies every stage for the lesson’s check-in endpoint', () => {
    expect(warns(GOOD)).toEqual([]);
    expect(stagesReady(apiFlow(GOOD))).toBe(8);
  });

  it('opens an old save (method, route, body, status, message, result) without warnings', () => {
    expect(warns(OLD)).toEqual([]);
    expect(warns({ ...OLD, route: '/checkins', method: 'GET' })).toEqual([]);
  });

  it('wants a clean path that names a thing', () => {
    expect(warns({ ...GOOD, route: '/api/createCheckIn' })).toContain('endpoint-path');
    expect(hint({ ...GOOD, route: '/api/createCheckIn' }, 'endpoint-path')).toContain('verb');
    expect(warns({ ...GOOD, route: 'api/check-ins' })).toContain('endpoint-path');
    expect(warns({ ...GOOD, route: '/api/check ins' })).toContain('endpoint-path');
    expect(warns({ ...GOOD, route: '/api/addresses' })).not.toContain('endpoint-path');
  });

  it('wants a method that fits the purpose', () => {
    expect(warns({ ...GOOD, method: 'GET' })).toContain('endpoint-method');
    expect(warns({ ...GOOD, method: 'DELETE' })).toContain('endpoint-method');
    expect(
      warns({ ...GOOD, method: 'GET', purpose: 'List the member’s saved check-ins for one week.' }),
    ).not.toContain('endpoint-method');
  });

  it('wants the purpose in one sentence of four words or more', () => {
    expect(warns({ ...GOOD, purpose: 'Check-ins.' })).toContain('endpoint-purpose');
    expect(
      warns({ ...GOOD, purpose: 'Accept one daily check-in. Return the saved record.' }),
    ).toContain('endpoint-purpose');
  });

  it('wants every field line to be a rule, quoting the first bad one', () => {
    const session = { ...GOOD, fields: `${RULES}\nminutes integer required` };
    expect(warns(session)).toContain('fields-parse');
    expect(hint(session, 'fields-parse')).toContain('“minutes integer required”');
  });

  it('wants required or optional on every line, and something required', () => {
    expect(warns({ ...GOOD, fields: 'habitName: string, 1-60 chars' })).toEqual(
      expect.arrayContaining(['fields-parse', 'fields-required']),
    );
    expect(
      warns({
        ...GOOD,
        fields: 'habitName: string, optional, 1-60 chars\nminutes: integer, optional, 1-1440',
      }),
    ).toContain('fields-required');
  });

  it('wants a limit on every text and number field', () => {
    const session = {
      ...GOOD,
      fields: 'habitName: string, required\nminutes: integer, required, 1-1440',
    };
    expect(warns(session)).toContain('fields-limits');
    expect(hint(session, 'fields-limits')).toContain('habitName');
    expect(warns({ ...GOOD, fields: `${RULES}\ndone: boolean, optional` })).toEqual([]);
  });

  it('flags an identity field in the body', () => {
    expect(warns({ ...GOOD, fields: `${RULES}\nownerId: string, required, 1-40` })).toContain(
      'fields-identity',
    );
    expect(warns({ ...GOOD, fields: `${RULES}\n- user_id: string, required, 1-40` })).toContain(
      'fields-identity',
    );
  });

  it('wants six steps, validation before saving, and the response', () => {
    expect(
      warns({ ...GOOD, trace: 'Validate the body at the boundary, then return 400 or 201.' }),
    ).toContain('trace-steps');
    const saveFirst = [
      'The client sends the request',
      'The route matches the handler',
      'The handler saves the check-in to the database',
      'Then it validates the fields',
      'It returns 201',
      'The client shows it',
    ].join('\n');
    expect(warns({ ...GOOD, trace: saveFirst })).toContain('trace-boundary');
    expect(hint({ ...GOOD, trace: saveFirst }, 'trace-boundary')).toContain('Move validation up');
    const noResponse = [
      'The member submits the form',
      'The route matches the handler',
      'The handler reads the body',
      'Validation runs at the boundary',
      'The handler saves the check-in',
      'The client clears the form',
    ].join('\n');
    expect(warns({ ...GOOD, trace: noResponse })).toEqual(['trace-response']);
  });

  it('wants a JSON success body and a code, message and details error', () => {
    expect(warns({ ...GOOD, successBody: 'id: demo' })).toContain('responses-success');
    expect(warns({ ...GOOD, successBody: '[]' })).toContain('responses-success');
    expect(warns({ ...GOOD, errorBody: '{"error":"Something failed"}' })).toContain(
      'responses-error',
    );
  });

  it('wants the error details to name planned fields', () => {
    const errorBody = JSON.stringify({
      error: { ...LESSON_ERROR.error, details: [{ field: 'duration', issue: 'too long' }] },
    });
    expect(warns({ ...GOOD, errorBody })).toContain('responses-fields');
    expect(hint({ ...GOOD, errorBody }, 'responses-fields')).toContain('duration');
  });

  it('flags a response that leaks internals or real data', () => {
    const errorBody = JSON.stringify({
      error: {
        message: 'TypeError: x is undefined\n    at saveCheckIn (src/routes/checkins.js:42:13)',
      },
    });
    expect(warns({ ...GOOD, errorBody })).toContain('responses-safe');
    const successBody = JSON.stringify({ ...LESSON_SUCCESS, email: 'sam@mailbox.test' });
    expect(warns({ ...GOOD, successBody })).toContain('responses-demo');
  });

  it('wants a valid, a bad-field, a broken-JSON and a wrong-route test run', () => {
    const only400 = recordRun(undefined, {
      method: 'POST',
      path: '/api/check-ins',
      body: '{}',
      status: 400,
    });
    expect(warns({ ...GOOD, runs: only400 })).toEqual(['test-valid', 'test-broken', 'test-route']);
    const onlyBroken = recordRun(undefined, run('POST', '/api/check-ins', '{oops'));
    expect(warns({ ...GOOD, runs: onlyBroken })).toContain('test-missing');
    expect(warns({ ...GOOD, runs: '{damaged' })).toEqual([]);
  });

  it('wants three never-include items and safe logging', () => {
    expect(warns({ ...GOOD, neverInclude: 'Stack traces\nSecrets' })).toContain('never-three');
    expect(warns({ ...GOOD, neverInclude: 'Stack traces, secret values, internal paths' })).toEqual(
      [],
    );
    expect(warns({ ...GOOD, logging: 'Log the full request body so we can debug.' })).toContain(
      'logging-safe',
    );
    expect(warns({ ...GOOD, logging: 'Log the request id and the note text.' })).toContain(
      'logging-safe',
    );
  });

  it('wants NAME=value settings with placeholders, kept out of git, fitted to the stack', () => {
    expect(warns({ ...GOOD, envVars: `${GOOD.envVars}\napiKey = something` })).toContain(
      'env-format',
    );
    const key = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    const leaked = { ...GOOD, envVars: `${GOOD.envVars}\nHABIT_BOARD_API_KEY=${key}` };
    expect(warns(leaked)).toEqual(expect.arrayContaining(['env-placeholder', 'confirm-safe']));
    const password = { ...GOOD, envVars: `${GOOD.envVars}\nDB_PASSWORD=hunter2` };
    expect(warns(password)).toContain('env-placeholder');
    expect(hint(password, 'env-placeholder')).toContain(
      'DB_PASSWORD: its value is not a placeholder',
    );
    expect(warns({ ...GOOD, envVars: 'APP_PORT=3000' })).toContain('env-gitignore');
    expect(warns({ ...GOOD, adapt: 'Express.' })).toContain('adapt-written');
  });

  it('flags a key anywhere in the plan, built at run time', () => {
    const key = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    expect(warns({ ...GOOD, trace: `${GOOD.trace}\nCalls the service with ${key}.` })).toContain(
      'confirm-safe',
    );
  });

  it('lists what is still to write in the final check, without warning', () => {
    const flow = apiFlow({ method: 'POST', route: '/api/check-ins', fields: RULES });
    const ready = flow.checks.find((check) => check.id === 'confirm-ready');
    expect(ready?.state).toBe('todo');
    expect(ready?.hint).toContain('the success response');
  });
});

describe('API Builder field rules', () => {
  it('reads each rule line, with bullets, any case and en dashes', () => {
    expect(
      parseFieldRules(
        [
          'habitName: string, required, 1-60 chars',
          '- minutes: Integer, Required, 1–1440',
          '2. note: string, optional, max 280 characters',
          'done: boolean, optional',
          'score: number, optional, min 0',
        ].join('\n'),
      ),
    ).toEqual([
      {
        name: 'habitName',
        type: 'string',
        required: true,
        min: 1,
        max: 60,
        line: 'habitName: string, required, 1-60 chars',
      },
      {
        name: 'minutes',
        type: 'integer',
        required: true,
        min: 1,
        max: 1440,
        line: 'minutes: Integer, Required, 1–1440',
      },
      {
        name: 'note',
        type: 'string',
        required: false,
        max: 280,
        line: 'note: string, optional, max 280 characters',
      },
      { name: 'done', type: 'boolean', required: false, line: 'done: boolean, optional' },
      {
        name: 'score',
        type: 'number',
        required: false,
        min: 0,
        line: 'score: number, optional, min 0',
      },
    ]);
  });

  it.each([
    ['minutes integer required', 'colon'],
    ['habit name: string, required', 'one word'],
    ['when: date, required', '“date” is not a type'],
    ['minutes: , required', 'needs a type'],
    ['done: boolean, optional, 1-2', 'boolean takes no limit'],
    ['minutes: integer, required, lots', 'limit should read'],
    ['minutes: integer, required, 60-1', 'low end'],
    ['note: string, optional, max 280, trimmed', 'too many parts'],
    ['note: string, max 280', 'required or optional'],
  ])('explains what is wrong with %s', (line, reason) => {
    expect(fieldRuleProblem(line)).toContain(reason);
  });

  it('accepts complete rules, and skips lines that do not parse', () => {
    expect(fieldRuleProblem('habitName: string, required, 1-60 chars')).toBeNull();
    expect(fieldRuleProblem('`done`: boolean, optional')).toBeNull();
    expect(parseFieldRules('minutes integer required\nwhen: date, required')).toEqual([]);
    // A line without required or optional still parses, as optional.
    expect(parseFieldRules('note: string, max 280')).toEqual([
      { name: 'note', type: 'string', required: false, max: 280, line: 'note: string, max 280' },
    ]);
  });
});

describe('API Builder local tester', () => {
  const details = (body: string): unknown =>
    (JSON.parse(body) as { error: { details: unknown } }).error.details;

  it('creates a valid check-in with 201 and trimmed demo values', () => {
    const response = send(
      'POST',
      '/api/check-ins',
      '{"habitName":"  Reading ","minutes":20,"note":"Read one chapter"}',
    );
    expect(response.status).toBe(201);
    expect(JSON.parse(response.body)).toEqual({
      id: 'demo_001',
      habitName: 'Reading',
      minutes: 20,
      note: 'Read one chapter',
      status: 'created',
    });
    expect(send('post', '/api/check-ins', '{"habitName":"Reading","minutes":1}').status).toBe(201);
  });

  it('answers the lesson’s 400 for minutes of -5', () => {
    const response = send(
      'POST',
      '/api/check-ins',
      '{"habitName":"Reading","minutes":-5,"note":"Read before dinner"}',
    );
    expect(response.status).toBe(400);
    expect(response.body).toBe(JSON.stringify(LESSON_ERROR, null, 2));
    expect(response.reason).toBe(
      'minutes was -5, outside 1–1440, so the boundary rejected it before any work ran.',
    );
  });

  it('treats a habit name of spaces as missing', () => {
    const response = send('POST', '/api/check-ins', '{"habitName":"   ","minutes":20}');
    expect(response.status).toBe(400);
    expect(details(response.body)).toEqual([{ field: 'habitName', issue: 'is required' }]);
    expect(response.reason).toContain('habitName was only spaces');
  });

  it('checks types and lengths, and counts every problem', () => {
    expect(
      details(send('POST', '/api/check-ins', '{"habitName":"Reading","minutes":"20"}').body),
    ).toEqual([{ field: 'minutes', issue: 'must be an integer' }]);
    expect(
      details(send('POST', '/api/check-ins', '{"habitName":"Reading","minutes":2.5}').body),
    ).toEqual([{ field: 'minutes', issue: 'must be an integer' }]);
    const long = JSON.stringify({ habitName: 'x'.repeat(61), minutes: 20 });
    expect(details(send('POST', '/api/check-ins', long).body)).toEqual([
      { field: 'habitName', issue: 'must be 1–60 characters' },
    ]);
    const twice = send('POST', '/api/check-ins', '{"minutes":0}');
    expect(details(twice.body)).toEqual([
      { field: 'habitName', issue: 'is required' },
      { field: 'minutes', issue: 'must be a number between 1 and 1440' },
    ]);
    expect(twice.reason).toBe(
      'habitName was missing (and 1 more problem), so the boundary rejected it before any work ran.',
    );
  });

  it('refuses broken JSON and a body that is not an object', () => {
    const broken = send('POST', '/api/check-ins', '{"habitName":');
    expect(broken.status).toBe(400);
    expect(details(broken.body)).toEqual([{ field: 'body', issue: 'must be a JSON object' }]);
    expect(broken.reason).toContain('not valid JSON');
    const list = send('POST', '/api/check-ins', '[1,2]');
    expect(list.status).toBe(400);
    expect(details(list.body)).toEqual([{ field: 'body', issue: 'must be a JSON object' }]);
    expect(list.reason).toContain('a list');
  });

  it('refuses a field that is not in the rules', () => {
    const response = send(
      'POST',
      '/api/check-ins',
      '{"habitName":"Reading","minutes":20,"ownerId":"u_1"}',
    );
    expect(response.status).toBe(400);
    expect(details(response.body)).toEqual([
      { field: 'ownerId', issue: 'is not an accepted field' },
    ]);
  });

  it('answers 404 for a wrong path and 405 for a wrong method', () => {
    const missing = send('POST', '/api/checkins', '{}');
    expect(missing.status).toBe(404);
    expect(JSON.parse(missing.body)).toMatchObject({ error: { code: 'NOT_FOUND' } });
    const wrong = send('GET', '/api/check-ins', '');
    expect(wrong.status).toBe(405);
    expect(JSON.parse(wrong.body)).toMatchObject({ error: { code: 'METHOD_NOT_ALLOWED' } });
    expect(errorLeakReason(missing.body)).toBeNull();
    expect(errorLeakReason(wrong.body)).toBeNull();
  });

  it('strips the query string and a trailing slash', () => {
    expect(
      send('POST', '/api/check-ins/?draft=1', '{"habitName":"Reading","minutes":20}').status,
    ).toBe(201);
  });

  it('matches a :id segment, and PATCH checks only the fields sent', () => {
    const patch = { method: 'PATCH', route: '/api/check-ins/:id' };
    const ok = simulateRequest(patch, RULES, {
      method: 'PATCH',
      path: '/api/check-ins/abc123',
      body: '{"minutes":30}',
    });
    expect(ok.status).toBe(200);
    expect(JSON.parse(ok.body)).toEqual({ id: 'demo_001', minutes: 30 });
    expect(
      simulateRequest(patch, RULES, {
        method: 'PATCH',
        path: '/api/check-ins/abc123',
        body: '{"minutes":0}',
      }).status,
    ).toBe(400);
    expect(
      simulateRequest(patch, RULES, { method: 'PATCH', path: '/api/check-ins', body: '{}' }).status,
    ).toBe(404);
  });

  it('answers DELETE with 204 and GET with 200', () => {
    const deleted = simulateRequest({ method: 'DELETE', route: '/api/check-ins/:id' }, RULES, {
      method: 'DELETE',
      path: '/api/check-ins/7',
      body: '',
    });
    expect(deleted).toMatchObject({ status: 204, body: '' });
    const read = simulateRequest({ method: 'GET', route: '/api/check-ins' }, RULES, {
      method: 'GET',
      path: '/api/check-ins',
      body: 'ignored',
    });
    expect(read.status).toBe(200);
  });

  it('accepts any JSON object when there are no rules yet', () => {
    const response = send('POST', '/api/check-ins', '{"anything":1}', '');
    expect(response.status).toBe(201);
    expect(JSON.parse(response.body)).toEqual({ id: 'demo_001', anything: 1, status: 'created' });
  });
});

describe('API Builder leak check', () => {
  it('passes the lesson’s responses and plain words', () => {
    expect(errorLeakReason(JSON.stringify(LESSON_ERROR, null, 2))).toBeNull();
    expect(errorLeakReason(JSON.stringify(LESSON_SUCCESS, null, 2))).toBeNull();
    expect(
      errorLeakReason('Select a habit from the list, at most 60 characters. Try again at 10:30.'),
    ).toBeNull();
  });

  it.each([
    [
      JSON.stringify({
        message: 'TypeError: x is undefined\n    at saveCheckIn (src/routes/checkins.js:42:13)',
      }),
      'stack trace',
    ],
    ['Traceback (most recent call last):', 'stack trace'],
    ['SELECT * FROM checkins WHERE id = 7', 'database'],
    [JSON.stringify({ message: 'relation "checkins" does not exist' }), 'database'],
    ['SQLITE_CONSTRAINT: UNIQUE failed', 'database'],
    ['Could not open C:\\Users\\dev\\app\\db.sqlite', 'file path'],
    ['Could not open /home/dev/app/server.js', 'file path'],
    ['Cannot find module in node_modules/express', 'file path'],
    ['Could not reach localhost:5432', 'internal host'],
    ['Upstream 10.0.0.12 timed out', 'internal host'],
    ['Upstream db.internal timed out', 'internal host'],
    ['process.env.HABIT_BOARD_API_KEY is missing', 'environment'],
    ['Owner: sam@mailbox.test', 'email'],
  ])('flags %s', (text, reason) => {
    expect(errorLeakReason(text)).toContain(reason);
  });

  it('flags a key, built at run time', () => {
    const key = ['sk', 'live', 'a1b2c3d4e5f6g7h8'].join('-');
    expect(errorLeakReason(`{"detail":"bad key ${key}"}`)).toBe('looks like an API key');
  });
});

describe('API Builder test runs', () => {
  it('reads damaged data as none, and drops bad entries', () => {
    expect(testRuns(undefined)).toEqual([]);
    expect(testRuns('{bad')).toEqual([]);
    expect(testRuns('{"method":"POST"}')).toEqual([]);
    expect(
      testRuns(
        '[{"method":"POST","path":"/x","body":"{}","status":201},{"method":"POST"},{"method":"GET","path":"/x","body":"","status":500}]',
      ),
    ).toEqual([{ method: 'POST', path: '/x', body: '{}', status: 201 }]);
  });

  it('keeps the latest 20 runs', () => {
    let raw: string | undefined;
    for (let i = 0; i < 25; i += 1)
      raw = recordRun(raw, { method: 'GET', path: `/${i}`, body: '', status: 404 });
    const runs = testRuns(raw);
    expect(runs).toHaveLength(20);
    expect(runs[0]?.path).toBe('/5');
    expect(runs[19]?.path).toBe('/24');
  });
});

describe('API Builder export', () => {
  it('exports the plan by section, with the tests run', () => {
    const result = apiResult(GOOD);
    expect(result).toMatch(/^Endpoint: POST \/api\/check-ins\nAccept one daily check-in/);
    for (const heading of [
      'Fields:',
      'Trace:',
      'Success response:',
      'Error response:',
      'Never include:',
      'Logging:',
      'Settings:',
      'Stack notes:',
    ])
      expect(result).toContain(`\n\n${heading}\n`);
    expect(result).toContain(
      'Tests run:\nPOST /api/check-ins → 201\nPOST /api/check-ins → 400\nPOST /api/check-ins → 400\nGET /api/check-ins → 405',
    );
    expect(apiResult({ ...GOOD, trace: '', adapt: '' })).not.toContain('Trace:');
  });

  it('exports an old save exactly as the earlier tool did', () => {
    expect(apiResult(OLD)).toBe(
      'POST /habits\nStatus 201\nHabit would be created in this practice scenario. No data was stored.\n\nResponse body input:\n{"name":"Read"}',
    );
    expect(apiResult({ method: 'GET', route: '/checkins' })).toBe(
      'GET /checkins\nLocal simulation has not been run for these inputs.',
    );
    expect(apiResult({ body: '{}' })).toBe(
      'POST /habits\nLocal simulation has not been run for these inputs.',
    );
    expect(apiResult({})).toBe('');
  });
});
