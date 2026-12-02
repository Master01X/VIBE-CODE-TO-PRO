# Worked solution: Week 8 · Day 2: Authentication — Sign-Up, Login, Sessions, and Password Resets

This exercise maps StoryShelf’s sign-up, login, session, and recovery behavior while minimizing personal data. This is one good paper-only solution; your own flow can differ while keeping authentication distinct from authorization and using a proven provider.

## 8. Privacy and safety guidance (read before the exercise)

StoryShelf uses a proven, maintained authentication provider for password and session handling. The app does not invent its own password storage or recovery system. Authentication establishes who is signed in; a separate authorization check decides which reading list that person may access. A valid session for Maya does not allow her to open Sam’s private list.

The fictional plan collects only the account identifier and credentials required by the provider’s chosen flow. It does not collect a phone number, birthday, or home address without a clear product need. Provider secrets and recovery details stay in trusted provider or server-side systems, never in the app’s client code, logs, screenshots, notes, or chat. For recovery, the app gives a neutral response such as “If an account matches, we’ll send instructions,” rather than confirming whether the address is registered. We use no real accounts, passwords, reset links, codes, service connections, or live tests.

## Step 1: Define the app and data-minimization choices (5 min)

The fictional app is StoryShelf, where readers save private reading lists. People need accounts so the app can keep each list associated with its owner and show it again on a later visit. For the paper plan, sign-up uses only the account identifier and password required by the chosen authentication provider. The provider handles the password securely; StoryShelf does not store a plain-text password or build its own credential system.

I will not collect a phone number or home address because neither is needed to save a reading list. I also leave out a birthday and government identity details. The point is not to gather a large profile “just in case”; every additional field creates more information to protect and explain. The example uses fictional names such as Maya and Sam, with no actual contact information. Success for this step means another learner can see the app’s purpose, the minimum sign-up data, and at least two fields deliberately excluded.

## Step 2: Map sign-up and login flows (10 min)

For sign-up, Maya opens the fictional StoryShelf sign-up screen, enters the minimum required account details, and submits them. StoryShelf hands the request to a proven, maintained authentication provider, which handles credential setup and any required verification. Success means the provider establishes an account or a clearly described verification state, and StoryShelf can recognize Maya as authenticated when the provider’s flow says she is signed in. The safety note is that StoryShelf does not implement password storage itself or expose provider secrets in client code.

For login, Maya opens the sign-in screen and submits her credentials through the provider-supported flow. The provider verifies her identity and establishes a session. Success means StoryShelf can identify Maya as the signed-in user; it does not mean she can access everyone’s lists. The authorization check still limits her to her own list. These are three clear stages for each flow: user action, provider handling, and observable result. No real credentials or service configuration are part of the example.

## Step 3: Map session behavior and an authorization boundary (10 min)

After login, an active session means StoryShelf can recognize Maya for the period allowed by the provider’s session policy without asking her to enter her password on every screen. If she refreshes while the session is still valid, the app recognizes the same authenticated user and can show her list after checking authorization. It should not treat the browser or a visible screen alone as proof that access is allowed.

If the session expires or becomes invalid, StoryShelf returns Maya to a sign-in or safe reauthentication step and does not show private list contents until identity is established again. One authorization boundary is the list owner: an authenticated Maya may read or edit Maya’s own list, but may not read Sam’s list. The session answers “who is signed in?”; the ownership rule answers “which list may this person access?” That difference stays visible in the paper flow, even after a successful login.

## Step 4: Map a safe password-reset flow (10 min)

Maya selects “Forgot password?” on the StoryShelf sign-in screen and enters the account identifier used for recovery. StoryShelf responds with neutral wording: “If an account matches, we’ll send instructions.” That message does not reveal whether the account exists. Next, the proven authentication provider manages verification and recovery using its supported process; StoryShelf does not invent security questions or send a password directly.

After Maya successfully completes the provider-managed verification, she sets a new password through that flow. The provider applies its recovery safeguards and may invalidate old sessions according to the configured policy. Maya then signs in again if required, and StoryShelf checks her authorization before showing her private list. The steps contain no real link, code, credential, email address, or live integration. This is deliberately high-level because the exercise is about safe boundaries, not implementing recovery. If a detail depends on the provider, I mark it as provider-managed rather than guessing.

## What a strong answer shows

- Only necessary fictional account data is collected, with excluded fields named.
- Sign-up and login use a proven, maintained authentication provider.
- Session validity identifies the user but does not grant access to other users’ lists.
- Password recovery is provider-managed and uses a neutral response.
- No real credentials, secrets, personal data, or live integration details appear.
