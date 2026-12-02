# Worked solution: Week 10 · Day 5: Find the Root Cause Before Fixing the Symptom

This exercise ranks fictional explanations for duplicate StudySprint reminders and drafts a diagnosis-first request. This is one way to reason from the supplied evidence; your confidence should change when new observations arrive.

## Step 1: Read the report (7 min)

Facts from the report are: the expected behavior is one weekly reminder; a test run observed two; the configuration note lists two scheduler registrations; the test runs the scheduler once and has no repeated-run case; and the email template changed that week. Three hypotheses are: both registered schedulers send the reminder; a delivery retry or repeated processing creates a second message; or the test report counts one event twice.

The template change is a fact, but its connection to duplicate delivery is only a hypothesis. A template normally affects message content, yet I would not assume it cannot influence the observed report without checking. The report does not say which handler ran, whether a retry occurred, or how the test counts deliveries. Keeping these gaps visible prevents the team from turning a plausible cause into a conclusion.

## Step 2: Rank causes (8 min)

My first hypothesis is duplicate scheduler registration. Confidence is medium because the configuration notes show two registrations, but there is no evidence that both execute or each sends a message. The missing evidence is a safe observation of each registration’s invocation and delivery count.

My second hypothesis is retry or repeated-delivery behavior. Confidence is low to medium: a duplicate could result from a retry, but the report gives no retry evidence. I need an isolated trace showing attempts and whether they correspond to the same logical reminder. My third hypothesis is a test or reporting error. Confidence is low because two deliveries were observed, but we have not independently checked the count source. The missing evidence is the underlying fictional event records or test assertions. The template change is a lower-ranked lead until evidence connects content formatting to delivery count. These ratings express uncertainty, not numerical probability.

## Step 3: Choose a small check (10 min)

I would use an isolated test fixture and observe scheduler registration and delivery events without sending real email. First, record which scheduler handlers are registered and invoked during the single scheduled run. Then inspect whether the fictional delivery events contain one or two distinct send attempts for the same learner and schedule. If both handlers each produce an event, duplicate registration is supported. If one handler produces two attempts, examine its retry logic. If only one send event exists but the report says two, investigate the test’s counting or display.

The check should run only in a local or approved test environment with fictional data, and require no live provider call. If event instrumentation changes state or accesses a shared environment, I would get approval before proceeding. I would not fix anything until this observation identifies which explanation fits.

## Step 4: Write a diagnosis prompt (10 min)

I would ask: “Do not edit files. Expected: one weekly reminder for the fictional learner. Observed: two reminders in a test run. Evidence: the configuration note lists two scheduler registrations; the test runs the scheduler once and has no repeated-run case; the template changed this week. Rank plausible causes, cite supporting and missing evidence for each, and suggest the smallest read-only check that could distinguish duplicate scheduling, repeated delivery, and a reporting error. State what remains unknown and wait for approval before any change.”

A typical reply might prioritize the two registrations and recommend examining invocation counts, while noting that retry behavior and test counting are not ruled out. I would verify that advice against the actual authorized test evidence. The request makes the no-edit boundary clear and asks for ranked causes rather than a confident patch. It also requires unknowns and an approval gate.

## What a strong answer shows

- Facts and hypotheses are explicitly separated.
- Confidence reflects supporting and missing evidence rather than intuition.
- The proposed check distinguishes scheduler, retry, and reporting explanations.
- The test stays fictional and avoids real message delivery or production data.
- The assistant is asked to diagnose before editing.
