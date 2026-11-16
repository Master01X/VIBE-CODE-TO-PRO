# Week 8 · Day 4: File Uploads and Storage (Limits, Validation, and Safe Storage)

**Study time:** ~1.5 hrs  |  **Reading:** ~40 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- Why file uploads are a **trust boundary** and why every uploaded file must be treated as untrusted input
- How to set and explain **size limits** and **allowed formats** (and why "blocklists" are weaker than allowlists)
- Why you must **not trust a filename or client-provided content type**, and how to generate **safe identifiers** for stored files
- How to choose an appropriate **private vs public storage location** and **enforce authorization on access**
- How to communicate clear **retention and deletion expectations** to users
- How to produce a beginner-safe, offline **file policy** for a fictional app with observable completion criteria

> **Scope and safety for this lesson:** This is a defensive, planning-level lesson. You will **not** connect to cloud storage, upload services, credentials, or the network. You will **not** build or run a live upload feature. All examples use fictional apps and sample metadata so you can practice safe decisions on paper.

---

## 1. Why file uploads need extra care

When a user types text into a form, your app receives characters. When a user uploads a file, your app receives **bytes you did not write**, with a name, size, and claimed type chosen by someone else's device or by an attacker. A file can be larger than you expect, shaped differently than you expect, or used in ways you did not intend.

Because of that, file upload handling is a **trust boundary**: a point where outside data crosses into your system. Safe design assumes the file may be malformed, mislabeled, oversized, or sensitive until you have checked it against your rules.

A helpful mental model for this fictional lesson is **"Pawfolio,"** a pretend pet-profile app. Users want to upload a profile photo of their pet. Pawfolio's job is to accept only the files it truly needs, store them safely, show them only to people allowed to see them, and explain how long the files are kept.

**Defined before use:** **Validation** means checking input against rules you decided in advance (for example, "maximum 5 MB" or "JPEG/PNG only") and rejecting anything that does not clearly pass. Validation is a safety filter, not a guarantee that a file is friendly.

---

## 2. Limits and allowed formats

### 2.1 Restrict file size

Every upload feature should have a clear **maximum file size**. Limits protect your users (faster, predictable uploads), your app (storage and bandwidth costs), and your system (reduced risk of abuse).

For Pawfolio pet photos, a planning-level rule might be:

- **Maximum size:** 5 MB per image
- **Maximum count:** 1 profile photo per pet (replacing the old one is a separate, deliberate action)

The exact number depends on the use case, but the principle is stable: **choose a limit, document it, and enforce it**. If a file is too large, the app should reject it with a clear, user-friendly message (for example, "Please choose an image under 5 MB") rather than silently failing.

### 2.2 Restrict allowed formats (use an allowlist)

An **allowlist** states exactly which formats you accept. A **blocklist** tries to name what you reject. Allowlists are safer because you do not have to predict every dangerous or irrelevant format.

For profile photos, Pawfolio might allow only:

- `JPEG` (`.jpg`, `.jpeg`)
- `PNG` (`.png`)
- `WebP` (`.webp`)

Anything else is rejected, even if it "might" be an image. This keeps behavior predictable and reduces surprise processing paths.

> **Planning note:** Format checks should be treated as layered decisions (for example, comparing expected type information and verifying the file matches what you claim to accept). In this lesson we focus on the **policy**: decide the allowlist, enforce it consistently, and reject mismatches. We are not implementing a parser or running detection tools.

---

## 3. Never trust filenames or client-provided content types

### 3.1 Filenames are untrusted data

A file's original name comes from the uploader. It may be extremely long, contain confusing characters, include spaces or punctuation your systems do not handle well, collide with another file's name, or try to mislead a human reviewer (for example, looking like a different kind of file).

**Rule:** Do not use the original filename as the storage path or as a security decision. You may keep a sanitized copy as **display metadata** if useful, but storage must not depend on it.

### 3.2 Client-provided content types are claims, not proof

Browsers and clients often send a **content type** (also called MIME type, such as `image/png`) describing what they *say* the file is. This value is helpful as a hint, but it is **client-provided** and can be wrong or intentionally misleading.

**Rule:** Do not trust `Content-Type` (or a file extension) by itself. A safe policy treats type information as something to validate against your allowlist and to reject when it does not agree with what your feature accepts.

### 3.3 Generate safe identifiers

Instead of storing a file as `../../my stuff/funny-name (final).png`, generate a **safe identifier** that your system controls, such as a random unique ID, and store the mapping in your app's data model.

**Example (planning-level):**

| What you receive (untrusted) | What you store (system-controlled) |
|---|---|
| Original name: `fluffy's "best" photo!!.png` | Stored object key: `uploads/pets/9f3a1c2e-7b44-4d1a-b0ef-2f8c1d9a4e10` |
| Client says: `image/png` | Recorded allowed type after policy check: `image/webp` or `image/png` (as actually accepted by your rules) |
| Size: 2.1 MB | Recorded size: 2.1 MB (and confirmed <= 5 MB) |

The user can still see a friendly label in the UI if you choose, but the storage location and lookup use the safe identifier. This avoids path tricks, name collisions, and accidental disclosure through guessable filenames.

---

## 4. Where to store files and who may access them

### 4.1 Private vs public storage (choose intentionally)

Not every file should be reachable by anyone with a URL.

- **Public storage/location:** appropriate when the content is meant to be openly accessible (for example, a public marketing image). Access is broad by design.
- **Private storage/location:** appropriate when the content is user-specific or sensitive (profile photos, documents, receipts, messages). The file should not be publicly listable or guessable.

Pawfolio pet profile photos might be visible only to the pet's owner (and perhaps trusted caregivers). That suggests **private storage with authorized access**, not a public bucket where anyone can enumerate or guess links.

**Defined before use:** **Authorization** means checking whether a specific, authenticated user is allowed to perform an action (such as "view this pet's photo"). Authorization is different from authentication (proving who you are).

### 4.2 Enforce authorization on access

Storing a file privately is not enough if your app hands it out to anyone who asks. Safe access means:

1. Identify who is requesting the file (authentication context, planned by your app).
2. Check whether that person is allowed to access **that specific file** (authorization).
3. Only then provide access through an appropriate controlled mechanism.

**Do not rely on secrecy of a URL alone** for sensitive files. If a link can be guessed, forwarded, or cached in the wrong place, "hidden" does not mean protected.

### 4.3 Keep storage decisions simple and documented

A beginner-safe plan answers, in writing:

- Where does this file type live (private or public)?
- Who can upload it?
- Who can view or download it?
- Who can replace or delete it?
- How is access checked every time?

If you cannot answer these questions clearly, the feature is not ready to implement.

---

## 5. Retention and deletion expectations

Users deserve to know what happens to their files over time. **Retention** is how long you keep data. **Deletion** is how you remove it when it is no longer needed or when a user requests removal (subject to your product and legal obligations, which you should state clearly and honestly).

A clear, beginner-friendly policy should communicate:

- **Purpose:** why you store the file (e.g., "to show your pet's profile photo").
- **Retention period:** how long you keep it (e.g., "until you replace or delete it, or until you delete your account" — use wording that matches reality).
- **Deletion expectations:** what "delete" means in your app (e.g., removed from the profile now; backups or logs may have separate, documented timelines if applicable — never promise instant erasure everywhere unless it is truly true).
- **User actions:** how a user can replace or request deletion.

Avoid vague promises. Clear, limited statements build trust and reduce privacy risk.

---

## 6. Privacy and safety guidance

File uploads often contain personal or sensitive information, sometimes unexpectedly (faces, locations, documents, children's information, metadata). Treat uploads with privacy care:

- **Collect the minimum:** accept only file types and sizes you actually need.
- **Limit access:** default to private storage and least-privilege authorization.
- **Avoid leaking details:** error messages should be helpful but should not reveal internal paths, storage keys, or system internals.
- **Do not log sensitive contents:** logs should not contain file bytes, secrets, or unnecessary personal data.
- **Plan for removal:** have a clear retention/deletion story before storing user files.
- **Be honest in UI copy:** tell users what the upload is for and how it will be handled.

> **Safety reminder:** This lesson uses fictional data and offline planning only. Never test upload ideas with real personal documents, real credentials, or real user data in an unsafe environment.

---

## 7. Worked example: Pawfolio's profile-photo policy (planning-level)

**Scenario:** Pawfolio lets a signed-in owner upload one profile photo per pet.

**Policy decisions (defensive):**

1. **Allowed formats (allowlist):** JPEG, PNG, WebP only. Reject all others.
2. **Size/count limits:** max 5 MB, one active photo per pet.
3. **Untrusted inputs:** original filename and client `Content-Type` are recorded as claims at most; neither determines the storage path or access.
4. **Safe identifier:** generate a random unique ID for the stored object and keep a database record linking `(owner, pet, object_id, accepted_type, size, created_at)`.
5. **Storage location:** private storage (not publicly listable).
6. **Authorization:** only the pet's owner (and explicitly authorized caregivers, if the product supports them) may view, replace, or delete the photo. Every access request checks permission for that specific pet.
7. **Retention/deletion:** keep the current photo until the owner replaces or deletes it, or deletes the pet/account; communicate this in plain language near the upload control and in help/privacy text.
8. **User messaging:** "Upload a JPG, PNG, or WebP image up to 5 MB. Only people you authorize can view this photo. You can replace or remove it at any time."

This worked example shows that "safe upload" is mostly **clear rules and boundaries**, not cleverness.

---

## 8. Practice / Exercise (≈40 min): Offline file-policy exercise (fictional app)

You will write a one-page **upload and storage policy** for a fictional app. No coding, no network, no real files, and no storage services.

### Choose one fictional app
- **CampusClub Board:** students upload a club logo image.
- **RecipeBox:** users upload a photo of a finished dish.
- **Pawfolio:** owners upload a pet profile photo (you may extend the worked example).

### Part A: Define limits and allowed formats (10 min)
Write a short "Upload rules" section that states:
- Maximum file size (pick a reasonable number and justify it in one sentence).
- Allowed formats as an **allowlist** (name the formats/extensions you accept).
- What happens when a file is too large or not on the allowlist (clear rejection message).

**Completion check (Part A):** I can point to a specific size limit, a specific allowlist, and a specific rejection outcome.

### Part B: Treat inputs as untrusted and generate safe identifiers (10 min)
Create a small table with **two fictional upload attempts** (invent harmless names/sizes/types). For each, record:
- The untrusted original filename and client-provided content type.
- Whether it passes your policy (and why/why not).
- If accepted, the **system-generated safe identifier** you would store (you can invent a UUID-like value) and what metadata you would keep.

**Completion check (Part B):** My table shows that I do not use the original filename or client type as trusted storage decisions, and accepted files receive a safe identifier.

### Part C: Storage location, authorization, and retention (15 min)
Write three labeled paragraphs:
1. **Storage location:** private or public, and why this fits the fictional app.
2. **Authorization:** who may upload/view/replace/delete, and the rule "check authorization on every access."
3. **Retention and deletion:** how long files are kept, how users can remove them, and what you will communicate (clear, honest wording).

**Completion check (Part C):** I have named a storage choice, an access-control rule for specific users/resources, and a plain-language retention/deletion expectation.

### Part D: Privacy and safety review (5 min)
Add a checklist of at least **five** privacy/safety statements your fictional app will follow (for example: allowlist only, no trusting filenames, private-by-default for user content, no sensitive data in logs, clear deletion message).

**Completion check (Part D):** I can verify at least five concrete safety/privacy statements and confirm I used no real data, no credentials, and no network or live storage.

**Overall observable completion criteria:** You have a single offline policy document (notes or a page) containing Parts A–D with all completion checks satisfied for a fictional app.

---

## Quiz (answers at the bottom)

1. Why should file uploads be treated as a trust boundary?
2. Why is an allowlist of formats safer than a blocklist for uploads?
3. Why must an app not trust the original filename or the client-provided content type?
4. What is a safe identifier, and why is it useful for stored files?
5. What is the difference between private and public storage, and why must authorization be enforced on access?
6. What should users be told about retention and deletion of uploaded files?

<details>
<summary>Answers</summary>

1. Because uploaded files are untrusted input from outside your system: their size, name, claimed type, and contents may be malformed, mislabeled, oversized, or malicious until checked against your rules.
2. An allowlist accepts only formats you explicitly support, which is predictable and limits surprise processing paths. A blocklist tries to anticipate every bad format and can miss new or unexpected cases.
3. Both are controlled or influenced by the client and can be wrong or misleading. Using them as trusted decisions can cause naming collisions, path issues, incorrect handling, or security mistakes; storage and access must rely on system-controlled rules and identifiers.
4. A safe identifier is a system-generated value (such as a random unique ID) used to name/reference the stored object. It prevents reliance on untrusted names, reduces guessability/collisions, and cleanly separates display names from storage paths.
5. Public storage is broadly accessible by design; private storage restricts access. But private storage alone is not enough—authorization must be checked on every access so only permitted users can view or change a specific file.
6. They should be told, in clear and honest language, why the file is kept, how long it is retained, how they can replace or delete it, and what deletion means in the product (without promising more than is true).

</details>

---

## Key terms

| Term | Meaning |
|---|---|
| **Trust boundary** | A point where untrusted outside data enters your system and must be validated and handled carefully |
| **Validation** | Checking input against explicit rules (size, format, etc.) and rejecting what does not pass |
| **Allowlist** | A list of explicitly permitted values/formats; safer than trying to block everything else |
| **Blocklist** | A list of explicitly rejected values; easier to bypass or leave incomplete than an allowlist |
| **Content type (MIME type)** | A label describing a file's media type (e.g., `image/png`); when client-provided it is a claim, not proof |
| **Safe identifier** | A system-generated, controlled value (often random/unique) used to store and reference a file instead of an untrusted name |
| **Private storage** | Storage not broadly accessible to the public; access should be granted only through controlled checks |
| **Public storage** | Storage intended to be openly accessible; appropriate only for content meant for broad access |
| **Authorization** | Verifying that a specific user is allowed to access or modify a specific resource |
| **Retention** | How long data/files are kept |
| **Deletion** | Removing data/files according to product behavior and communicated expectations |

---

## Your notes / upload-policy template

```
Fictional app name:
Purpose of the upload:

Upload rules
- Max size:
- Allowed formats (allowlist):
- Rejection message/behavior:

Untrusted inputs I will NOT trust:
- Original filename because:
- Client-provided content type because:

Safe identifier plan:
- Example stored key/ID:
- Metadata I will record:

Storage and access
- Location (private/public) and why:
- Who can upload/view/replace/delete:
- Authorization check on every access:

Retention and deletion
- How long kept:
- How user removes/replaces:
- What I will tell the user (plain language):

Privacy and safety checklist
- [ ]
- [ ]
- [ ]
- [ ]
- [ ]

Something I'm still unsure about:
-
```

---

## Day 5 preview: Payments (hosted checkout, webhooks, and test mode)

Tomorrow we look at accepting payments in a beginner-safe way: using **hosted checkout** so your app does not handle sensitive payment fields directly, understanding **webhooks** as server-to-server notifications you must verify and handle carefully, and using **test mode** to practice without real money. A key safety rule: **never handle raw card data** in your own app when a hosted/payment-provider flow is available.
