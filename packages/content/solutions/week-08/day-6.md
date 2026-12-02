# Worked solution: Week 8 · Day 6: Email and Notifications — Transactional Messages, Templates, and Deliverability Basics

This practice builds a fictional, local-only notification plan with three message types, privacy rules, and safe retry handling. This is one useful example; your own message topics may differ if they are clearly categorized and respect user attention.

## Step 1: Define 3 fictional message scenarios (8 min)

The fictional app is Pinecone Notes. Its first scenario is a password-reset request, a necessary transactional message tied to a user action; the purpose is to explain the recovery next step. Consent for marketing is not the reason for this message, but it should remain limited to the requested recovery. The second scenario is a sign-in alert, also transactional, because it informs the account holder about a security-related event. It should be relevant and avoid exposing sensitive details.

The third scenario is a weekly writing tip, which is marketing because it encourages engagement rather than completing an account action. It is optional and should be sent only according to the user’s preferences, with an unsubscribe or opt-out path. In the plan, I record each event’s name, category, purpose, and whether consent/preferences apply. The example makes no claim about legal requirements in a particular location; it simply follows the lesson’s safe design rule to respect choices for promotional contact.

## Step 2: Draft clear, minimal templates (10 min)

For the reset message, the sender is Pinecone Notes, the subject is “Password reset requested,” and the body says: “We received a request to reset your Pinecone Notes password around {time_window}. If this was you, continue from the app’s sign-in page. If it wasn’t you, you can ignore this message and review your account security.” The placeholder is an approximate time window; no password or secret reset token appears.

For a sign-in alert, the sender is Pinecone Notes and the subject is “A sign-in was detected.” The body says: “A sign-in to your account was recorded around {event_time}. If this was you, no action is needed. If not, open the app’s sign-in page to review your account.” For marketing, the sender is Pinecone Notes, subject “A writing tip for this week,” and body “Try setting aside {focus_period} for one note today. Manage preferences or unsubscribe in the app.” All three explain context and next steps, use minimal placeholders, and avoid sensitive information.

## Step 3: Add privacy/safety and logging rules (7 min)

First, templates and logs never contain passwords, API keys, access tokens, secret reset links, or full private message bodies. Second, operational logs use fictional or redacted recipient labels, event type, template ID, timestamp, and outcome such as queued or failed; they omit unnecessary personal data. Third, marketing messages are sent only according to documented preferences and include an opt-out path. Fourth, non-urgent writing tips are limited in frequency and respect quiet hours. Fifth, a transactional message stays focused on its purpose, with no unrelated promotional content.

These rules make the plan reviewable: a teammate can see what must not be recorded and which choices apply to each message type. I do not write a real address, real account name, secret, or full sensitive payload into this fictional note. If the app cannot honor a preference or cannot suppress sensitive data from its logs, the plan needs to be corrected before any real sending is considered.

## Step 4: Plan retry/failure handling without duplicate spam (10 min)

For the fictional sign-in alert, I assign event ID `notification_demo_208`. A temporary provider-busy outcome is retryable; an invalid destination is non-retryable and should be marked for review rather than retried repeatedly. The conceptual plan allows at most two retries, with a longer wait before each retry, then stops and records a final failure status. These are planning values for the example, not facts about a real provider.

Before retrying, the system checks whether this event ID is already delivered or in progress. A successful delivery changes the state so another attempt does not create a duplicate message. The safe log fields are event ID, event type, timestamp, attempt number, and outcome category. Logs exclude recipient addresses, message bodies, authentication tokens, and secrets. If the final attempt fails, the app surfaces a safe status for support review without exposing private data to the learner. Nothing is actually sent.

## What a strong answer shows

- The three scenarios distinguish necessary transactional messages from optional marketing.
- Each template names the sender, gives context, and uses minimal content.
- Marketing preferences, opt-out, frequency, and quiet hours are considered.
- Logs exclude secrets and unnecessary personal data.
- Retry limits and event IDs prevent repeated delivery of the same logical message.
