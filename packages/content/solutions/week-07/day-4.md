# Worked solution: Week 7 · Day 4: REST Fundamentals and Safe Third-Party API Integration

This practice asked you to plan a third-party API integration on paper for a fictional feature: the feature and resource, the request and response plan, a list of things to verify in the official docs, a server-side key plan, and the filled planning template. No network, accounts or real keys are involved. Here is one good way to do it, and your own plan can differ.

## Step 1: Choose a fictional feature and resource

Feature: TripSpark, showing a three-day weather summary on a trip page for a city the member is planning to visit. The user goal is one sentence: see whether the next few days suit the trip before booking anything.

The main resource is a forecast for a city, and the secondary resource is the city itself, because the forecast is reached through a city identifier. Both live under a placeholder service at api dot example hyphen weather dot test, which is a teaching address and not a real company.

The minimal data needed is deliberately short: for each of the three days, a date, a one-word summary such as Clear or Cloudy, and a high temperature in Celsius. The city name comes back once so the page can label the block. Nothing about the traveller is needed, and that is the point.

Minimal fields are a safety decision, not just a tidiness one. Every field requested is data the page must then handle, store or display. Asking for less keeps the page simpler and keeps personal data out of a request that has no reason to carry it. The plan names those three fields and stops.

## Step 2: Draft the request/response plan

Client to your backend: a GET request to your own app at the path slash api slash trip weather, with two query values, the city and days set to three. The browser never talks to the weather service directly.

Backend to the third-party service, planned: a GET request to the forecast path for the city, with the days value, an accept header of JSON, and an authorization header carrying the word Bearer followed by a placeholder token. The exact header format is to verify, because providers differ.

The success case: a 200 OK status, a JSON body with the city name, the day count and a list of three day objects, each holding a date, a summary and a high temperature. All values in the plan are demo values.

Three non-success cases, each with a consequence for the page. A 400 bad request means the city or day count was malformed, so the page should say the request could not be understood and keep the form as it was. A 404 not found means the city is not in the service's list, so the page should say that city is not covered yet and suggest checking the spelling. A 429 too many requests means the plan's request budget is used up, so the page should say the forecast is unavailable for now and offer to try later, with no rapid repeats. A 503 service unavailable behaves like the 429 case from the member's point of view: a short, calm message and a way back.

What the caller sees is your own app's error shape, not the provider's. That keeps a change of provider from leaking into the interface.

## Step 3: Official-doc verification checklist

Seven items, each marked unverified in this paper exercise, because there is no real provider to read.

- Base URL and version: whether the service is on version one and whether the host is correct.
- Authentication: which scheme is used, which header carries it, and what happens when a token is missing.
- Endpoint and parameters: the exact forecast path, whether the city is a name or an identifier, and whether days is supported and what its limits are.
- Required and optional fields: whether any field in the request is compulsory, and whether the response adds fields the plan has not listed.
- Response schema: the exact field names and types, since the plan's names are guesses.
- Error format and status codes: whether errors arrive in a documented shape, because your app has to translate them.
- Rate limits and terms: the request budget, any retry guidance, and whether the returned data may be stored or cached.

Marked honestly, that is seven items with the word unverified beside each, and two open questions to resolve before any code: the city identifier question and the caching question.

## Step 4: Safety and server-side key plan

The secret lives in one place: an environment variable on the server, named WEATHER underscore API underscore KEY, holding the placeholder API underscore KEY underscore PLACEHOLDER. A second variable holds the base URL so it can change between environments without a code edit.

The front end must never receive that value. Anything shipped to a browser can be read by the person using it, and a key in the page is a key handed out. The browser instead calls your endpoint, and your endpoint adds the header.

Keeping it out of sight takes small habits. The local environment file is untracked and listed in the ignore file. Only a placeholder example file is committed. The key is never printed in a log line, never pasted into a chat or a screenshot, and never placed in an error message that reaches the page. If a key is ever exposed, the response is to revoke and replace it, not to hope.

For limits and failures: handle 429 and 5xx with a calm message and a manual retry, never an automatic loop. One request per city selection, not one per keystroke, and a short cache so returning to the same trip does not spend the budget twice.

## Step 5: Fill the notes and API-planning template

The template is mostly a tidy copy of the four steps above, so the useful part here is the rows that force a decision.

- Feature and goal: TripSpark, a three-day weather summary for a chosen city.
- Resources and endpoints: forecast and city, reached through your own app endpoint and one planned third-party path.
- Request plan: GET, the placeholder forecast URL, the accept and authorization headers, and no body.
- Success response: 200 with the city, a day count and three day objects.
- Cases to handle: 400, 404, 429 and 503, each with its own short message.
- Verify in current docs: the seven items from Step 3, all still unverified.
- Security plan: key in a server environment variable, front end receives only the summary, no secrets in logs or screenshots.
- Rate limit and error notes: manual retry, cache the summary, one request per selection.
- Open questions: city name or identifier, and whether the data may be cached.
- Preview of tomorrow: the same feature needs a loading state, an empty state for a city with no coverage, and an error state with a retry.

## What a strong answer shows

- A fictional feature with a named resource and a deliberately small list of fields.
- One planned request path through your own backend, with placeholder values everywhere and no real credentials.
- A success shape and at least three failure cases, each with what the member would see.
- Documentation checks marked unverified rather than presented as facts.
- A server-side key plan that explains why the browser must not hold the secret, plus a sane limit and retry note.
