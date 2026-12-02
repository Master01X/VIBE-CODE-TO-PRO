# Worked solution: Week 9 · Day 1: Safe AI Context — What Never to Share and How to Redact

This practice identifies sensitive values, rewrites a debugging question safely, and plans what to do after a secret is exposed. This is one good way to preserve useful context without sharing raw secrets; your own checklist can differ.

## Step 1: Spot the secrets (10 min)

In the fictional snippet, `OPENAI_API_KEY` is an API key, so I replace its value with `<API_KEY_PLACEHOLDER>`. `AUTH_TOKEN` is an authentication token and becomes `<AUTH_TOKEN_PLACEHOLDER>`. `DB_PASS` is a password and becomes `<DATABASE_PASSWORD_PLACEHOLDER>`. The support email is personal or contact information, even though its domain looks fictional, so I replace it with `learner@example.test` or simply `<SUPPORT_EMAIL>`. `CARD_LAST4` is payment-related information; I omit it if it is not needed, or write `<CARD_LAST4>` if the field itself matters to the question.

The safe result preserves variable names and shows which kinds of values exist, but no original values. I would also remove comments or nearby details if they reveal private infrastructure or a real person's identity. In a real prompt, I would never copy the unsafe snippet and redact it afterward if I could avoid doing so; I would prepare a sanitized copy first. This classification covers key, token, password, personal information, and payment data. The example remains fictional and offline.

## Step 2: Redact a real scenario (10 min)

I would ask: “I’m getting a 403 when a fictional staging upload request is rejected. The request uses an Authorization header with a bearer token, but I have not included the token or internal endpoint. What common permission, environment, or request-configuration causes should I check, and what safe debugging steps can confirm the issue without exposing credentials?”

This keeps the useful error code, request type, and environment category while leaving out the bearer token and any private host name or path. If an ordinary request identifier is useful, I can replace it with `<REQUEST_ID>`. I would also say that the token is from a staging setup only if that information is safe and necessary; I would not include account details or a secret-bearing URL. A typical reply might suggest checking whether the credential is valid for the intended environment, whether the account has the needed permission, and whether the request shape matches the documented interface. I would verify those suggestions against authorized documentation rather than treating them as facts.

## Step 3: Build your redaction checklist (8 min)

Before sharing, I check for API keys, tokens, passwords, private `.env` values, and certificates. I look for names, emails, addresses, customer records, payment details, and confidential project information. I replace useful structure with explicit placeholders instead of pasting truncated values, and I remove private URLs or paths unless they are essential and sanitized. I read the whole snippet, including comments and logs, rather than scanning only the obvious lines.

My final checks are: use fictional data where possible; include only the minimum context needed; confirm every file or excerpt has been sanitized; and make sure no real secret remains in the prompt, attachment, or screenshot. If I discover that a secret was already shared, I stop and follow the exposure response rather than assuming a placeholder or deletion made the old value safe. This checklist is practical to use immediately before sending.

## Step 4: Incident response drill (7 min)

First, I stop sharing and avoid making more copies of the exposed key. Second, I treat it as compromised and ask the credential owner to revoke or rotate it through the provider’s approved process; removing a chat message does not make the old key trustworthy again. Third, I report the incident through the team’s official channel and include only the minimum incident details, such as where and when exposure occurred, not the key itself.

Fourth, the responsible team follows its procedures to assess what the credential could access and reviews appropriate audit or usage records for suspicious activity. Fifth, they update legitimate systems with a replacement credential if required and improve prevention, such as using a secret manager, placeholders, and a pre-share check. I do not attempt a live rotation in this fictional exercise. The ordered response is containment, revocation or rotation, reporting, impact review, and prevention.

## What a strong answer shows

- Every sensitive category is identified and replaced or omitted.
- The debugging question retains useful context without a token or private endpoint.
- The checklist covers files, comments, logs, personal data, and payment details.
- Exposure is treated as compromise and handled through provider or team procedures.
- The response stays fictional and does not make network calls.
