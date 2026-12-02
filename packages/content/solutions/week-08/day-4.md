# Worked solution: Week 8 · Day 4: File Uploads and Storage (Limits, Validation, and Safe Storage)

This exercise creates an offline upload policy for a fictional Pawfolio pet-photo feature. This is one good solution; another app or limit can work if the policy is explicit, safe, and honest about access and deletion.

## Part A: Define limits and allowed formats (10 min)

For Pawfolio, I allow one active profile image per pet, up to 5 MB. This limit is a planning choice for a small profile-photo feature: it keeps the accepted upload bounded and gives the learner a clear rule to apply. The allowlist is JPEG, PNG, and WebP, including their usual `.jpg`, `.jpeg`, `.png`, and `.webp` filename extensions. An extension or client-provided content type is only a claim, not proof; a real implementation would validate the file against the accepted policy.

If a file is larger than 5 MB, Pawfolio rejects it and says, “Choose an image under 5 MB.” If the format is not on the allowlist or the claimed type does not match the accepted format, it says, “Choose a JPG, PNG, or WebP image.” The app does not silently accept an unknown type or reveal internal storage details. This is an allowlist, not a list of formats we hope to block. The policy describes decisions only; it does not upload or inspect a real file.

## Part B: Treat inputs as untrusted and generate safe identifiers (10 min)

Upload attempt one has the fictional filename `miso-photo.png`, a client claim of `image/png`, and a size of 2 MB. It is eligible under the stated size and format policy, subject to validation. Pawfolio assigns a made-up system-controlled identifier such as `pet-photo-demo-001`; it records the accepted format, size, pet reference, owner reference, and creation time. The original name may be shown as a label if useful, but it does not become the storage path.

Attempt two is `miso-photo.exe`, with a claimed type of `image/png` and a size of 6 MB. It fails both the size limit and the allowlist, so Pawfolio rejects it without assigning a stored object identifier. The mismatch is another reason not to trust the client’s type claim. In both cases the filename and content type are untrusted input. The system-generated identifier controls storage lookup, while minimal metadata supports the feature. These example names and identifiers are invented, and no real files are used.

## Part C: Storage location, authorization, and retention (15 min)

**Storage location:** Pet photos belong to individual profiles, so Pawfolio plans private storage. Publicly listable files would not fit the intended audience. The storage identifier is system-generated, not derived from the pet owner’s filename, and a hidden or hard-to-guess link is not treated as protection.

**Authorization:** A signed-in pet owner may upload, view, replace, or delete the photo for their own pet. A caregiver would receive access only if the product explicitly supports and records that permission. The trusted service checks authorization for the specific pet and file on every access, including viewing and downloading. A visible button or private location alone is insufficient.

**Retention and deletion:** The current image is kept while it is attached to the pet profile, until the owner replaces or removes it, or removes the pet/account according to the product’s stated policy. The interface should say why the image is stored and how the owner can remove it. Any backup retention must be explained accurately; Pawfolio should not promise instant deletion from every backup unless that is true.

## Part D: Privacy and safety review (5 min)

- Accept only the stated JPEG, PNG, and WebP allowlist and enforce the 5 MB limit.
- Treat original filenames and client-provided content types as untrusted claims.
- Generate a system-controlled identifier; never use the supplied name as a storage path.
- Keep user pet photos private and authorize each specific access.
- Do not put file bytes, secrets, or unnecessary personal data in logs.
- Explain the purpose, retention, replacement, and deletion policy clearly.
- Use only the fictional attempts above; no real data, credentials, network, or live storage.

These are concrete checks for the one-page policy. If any cannot be confirmed from the note, the exercise is not complete yet.
I would also confirm that rejection messages explain how to choose an acceptable file without exposing storage keys or internal paths. This makes the safety review useful to the owner while keeping operational details private.

## What a strong answer shows

- Limits and formats form a specific allowlist with clear rejection behavior.
- Untrusted names and type claims never control storage paths or authorization.
- Accepted files receive safe identifiers and only necessary metadata is kept.
- Private storage is paired with per-file authorization on every access.
- Retention and deletion language is clear without promising more than is true.
