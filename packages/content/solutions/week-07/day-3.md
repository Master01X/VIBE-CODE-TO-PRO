# Worked solution: Week 7 · Day 3: Routes, Request Handling, Validation, Errors, and Environment Variables

This practice asked you to plan one safe backend endpoint for the Community Habit Board: define it, trace the request and response, write validation rules for every field, draft two responses and a "never include" list, then fill in the planning template with placeholder settings. Here is one good way to do it, and your own plan can differ.

## Step 1: Define the endpoint

Feature: Community Habit Board, creating a check-in. Method and path: POST, to the check-ins path under api, written as slash api slash check-ins. Purpose in one sentence: accept a short daily check-in from a signed-in member and return the saved record, or a clear reason it was rejected.

The request body carries three fields.

- habitName: a string, required, the habit the member is reporting, such as "Reading".
- minutes: a number, required, how long they practised.
- note: a string, optional, one short line of context such as "Read one chapter before dinner".

Nothing else is accepted. If the body carries extra fields, the plan ignores them rather than storing them, because unknown fields are a sign the caller and the server disagree and should not quietly become data. The member's identity does not travel in the body; it belongs in the request's authentication context, which the project already handles.

Writing this down before the code matters. The field list is the contract, and every later step refers back to it. If you cannot say whether a field is required, the endpoint is not planned yet.

## Step 2: Trace the request/response flow

1. The member fills the check-in form and submits. The client builds a request with the POST method, the check-ins path, a content type of JSON, and the three field values.
2. The backend matches the method and path to its handler. If no route matches, the caller gets a not-found response and no handler runs.
3. The handler reads the request body and the current configuration, which it takes from environment variables rather than from code.
4. This is the boundary. Validation runs here, before any storage code: presence, type, range and length.
5. On failure, the handler stops and returns a bad-request response naming the field and the rule. Nothing is stored.
6. On success, the handler creates the check-in using the project's own storage approach and receives an identifier back.
7. The handler returns a created response containing only what the client needs: the identifier, the three fields and a short status word.
8. The client shows a confirmation and clears the form, or shows the field message and keeps what the member typed.

The single most important line is step four. Validation sits where untrusted data first enters server logic, not deeper in the storage layer and not only in the browser.

## Step 3: Design boundary validation rules

For habitName: it must be present, must be a string, must not be only spaces, and must be between 1 and 60 characters. A name longer than that is almost always a paste error, and a limit keeps stored rows predictable.

For minutes: it must be present, must be a number rather than a string that looks like one, must be a whole number, and must fall between 1 and 1440. The upper bound is one day in minutes; anything above it cannot be a daily practice.

For note: it may be absent, but if present it must be a string of at most 280 characters. Trim leading and trailing spaces before the length check so a note of spaces counts as empty rather than as content.

Two rules apply to the whole body. It must parse as JSON, and it must be an object rather than an array or a bare value. Both failures are reported the same calm way, without quoting the raw body back.

Now the sentence the practice asks for: client-side validation alone is not enough, because the browser is under the caller's control. Anyone can send the same request from a tool, skip the form entirely, or change the fields on the way, so the server has to check everything again at the boundary. Front-end checks are a courtesy that saves a round trip. They are not a security boundary.

## Step 4: Draft safe responses

Success returns a 201 created status and a small body: an identifier in the shape checkin underscore demo underscore zero zero one, the habit name, the minutes, the note and the word created. All values are demo values from the plan, not anything real.

A validation failure returns a 400 bad request status with a structure of three parts: a code reading VALIDATION underscore ERROR, a general message saying the request could not be processed because some fields are invalid, and a details list where each entry names the field and the issue, such as minutes must be a number between 1 and 1440. The caller learns exactly what to change and nothing about how the server is built.

Three things never appear in a response: stack traces or raw exception text, secret values such as tokens and environment variable contents, and internal details such as file paths, table names or private hostnames. Add a fourth for this feature: another member's check-in data.

One more habit worth writing down. The same rule applies to logs. Log the request identifier, the field that failed and the status code. Do not log the note text, because it is the member's own words.

## Step 5: Environment variables and the planning template

The filled template, in order.

- Feature and context: Community Habit Board, create check-in.
- Screen that uses it: the form where a member writes the daily check-in.
- Method and path: POST to the check-ins endpoint under api.
- Purpose: accept one check-in and return the saved record or a clear rejection.
- Request headers and body: JSON content type, plus the three fields described earlier, all with demo values.
- Validation rules: the three field rules and two body-level rules from Step 3.
- Success response: 201 with the demo identifier and the four values.
- Error response: 400 with a code, a message and a details list.
- Environment variables, names only: APP underscore PORT, set to 3000, and HABIT underscore BOARD underscore API underscore KEY, set to the placeholder YOUR underscore HABIT underscore BOARD underscore API underscore KEY underscore HERE. A base URL variable points at a placeholder host, api dot example dot com.
- Secrets handling: the local dot-env file stays untracked and listed in the git ignore file, only the placeholder example file is committed, and the key value is never logged or pasted into a chat.
- Stack adaptation: the route syntax, validation helper and error middleware all follow the project's existing backend rather than a new library, so these names are to confirm.
- Completion check: the plan names the endpoint, all six validation rules, both responses and both variables, with no real values anywhere.

## What a strong answer shows

- One endpoint with a clear method, path, purpose and a complete field list, with required and optional marked.
- A trace of at least six ordered steps that names the boundary explicitly, before storage.
- Validation rules for every field, with a limit or range as well as a presence check.
- A written reason that browser checks are not a security boundary, in your own words.
- Two safe example responses, a "never include" list of three or more items, and placeholder-only settings that stay out of source control.
