# Worked solution: Week 9 · Day 3: Input Validation — Trust the Server, Not the Browser

This practice turns StudySprint’s fictional signup requirements into server rules, example outcomes, and safe feedback. This is one consistent solution; your messages can differ if they guide correction without replacing authoritative server checks.

## Step 1: Copy the fictional requirements (8 min)

For `displayName`, require text and accept 1 to 40 characters after the documented trimming behavior. This is a requiredness, type, and length rule. For `email`, require text, limit it to 254 characters, and check basic syntax with the application’s chosen maintained helper; this covers requiredness, type, length, and format, but it does not prove inbox ownership.

For `weeklyGoal`, require an integer from 1 through 7, which covers requiredness, type, and numeric range. For `track`, require exactly one of the allowed values, `web` or `data`; this covers requiredness, type, and allowed choices. The server applies these rules before saving or using the values. The browser may repeat simple checks to help the learner catch an error sooner, but the written server rules remain authoritative. If trimming is used, it is documented and applied consistently rather than happening silently.

## Step 2: Make a small test table (12 min)

For a normal fictional profile with `Sam Lee`, `sam@example.test`, goal `4`, and track `web`, the message is “Profile details look good,” and the server may continue to the next approved signup step. For a blank display name, the message is “Enter a display name between 1 and 40 characters”; the server rejects the name and does not save the submission. For goal `9`, say “Choose a weekly goal from 1 to 7,” then reject it without saving.

For the text value `four`, say “Enter a whole number from 1 to 7” and reject the goal field. For track `robotics`, say “Choose Web or Data” and reject the track field. Each response names the field and the correction, not an internal path or stack trace. The normal case is accepted only if every other field also passes. The invalid examples are ordinary fictional mistakes, not attack payloads.

## Step 3: Separate the responsibilities (8 min)

The browser can show a required marker, highlight an empty name, or explain that a goal must be between 1 and 7 before the form is submitted. The server repeats all authoritative checks for the submitted values, because requests can come from clients that do not run the browser code. It rejects invalid data before saving or taking an important action.

Validation does not establish who submitted the form or what that person may access. Authentication answers who is making the request. Authorization decides whether that identity may perform an action on a resource. Output handling is another responsibility: accepted text still needs safe treatment when shown later. For StudySprint, successful validation of `sam@example.test` also does not prove the user owns that inbox; a separate verification flow would be needed. The design therefore keeps four concerns distinct rather than treating a passing form as permission.

## Step 4: Review your error messages (7 min)

I read each message as if I were a learner trying to fix the field. “Invalid request” is too vague, so I use “Choose a weekly goal from 1 to 7.” A message such as “database field constraint failed” reveals an internal implementation detail and does not help the learner, so I replace it with the field-specific correction. I also avoid repeating sensitive submitted values in the response or logs.

The messages remain calm and actionable: enter a display name within the stated length, check the email format, choose a whole-number goal from 1 to 7, or select Web or Data. The server’s internal diagnostics, if needed, should be handled through the approved privacy-aware process rather than shown to the user. I would keep the same rule and message meaning across browser and server so the learner does not receive contradictory guidance. The example contains no real data or service calls.

## What a strong answer shows

- Each field has explicit requiredness, type, length, range, or choice rules.
- Ordinary accepted and rejected examples have clear expected results.
- Invalid submissions are rejected before saving.
- Browser feedback is useful but the server enforces the rules.
- Messages guide correction without exposing internal details or sensitive values.
