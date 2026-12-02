# Worked solution: Week 9 · Day 2: Secrets Management and Dependency Safety

This practice reviews a fictional project snapshot, plans safe corrections, handles a made-up exposure, and assesses package metadata. This is one cautious paper review; the actual package decision should depend on trusted evidence and project policy.

## Step 1: Create a fictional project snapshot (8 min)

The `app.js` example contains a hardcoded API key, which must be removed from source and loaded from the runtime environment instead. The `.env` file contains a mail token and is not named in `.gitignore`, so it could be added accidentally while untracked. The `.env.example` file is appropriate to commit only if its values remain placeholders and it contains no copied credentials. The current `.gitignore` lists only `node_modules`, so it does not protect the local environment file.

The snapshot also uses an environment mode setting, but that is not itself a secret. I distinguish it from the key and token so I do not incorrectly classify every configuration value as sensitive. I would keep development and production credentials separate, with limited permissions for each. This review uses only the fictional content in the lesson; I do not inspect any real `.env` file, credential store, or project snapshot.

## Step 2: Write a safe fix plan (8 min)

In `app.js`, remove the hardcoded credential and read the named key from the process environment. The program should stop with a clear, non-sensitive error if the required variable is missing; it must not print the value. Keep the local `.env` file on the developer’s machine and ignore `.env` and other secret-bearing variants. Keep `.env.example` tracked with variable names and placeholder values only.

Development uses a separate restricted development credential; production uses a different credential managed in the deployment’s trusted secret store. Neither should be reused across environments. Before a change is committed, review tracked and staged files for accidental secret content. If a key has already been committed, adding `.env` to `.gitignore` does not undo that exposure, so revoke or rotate the key and follow the incident process. These steps fix the code, repository hygiene, and environment separation without installing anything.

## Step 3: Exposure response drill (7 min)

For the fictional `.env` paste, first stop sharing and avoid reposting or copying the contents. Treat every exposed credential as compromised and have its owner revoke or rotate it through the relevant provider or team procedure. Then notify the designated incident contact, describing where and when the file was shared without repeating its values.

Next, review the scope of access and relevant audit information according to the team’s process, and update legitimate systems if replacement credentials are issued. If the file reached version control or another system, follow the approved cleanup and communication process; deleting the visible copy alone is not enough. Finally, prevent recurrence by ignoring local secret files, keeping placeholders in templates, and adding a review step. This is a written drill only, so no real credential is rotated and no actual system is checked.

## Step 4: Assess fictional package metadata (12 min)

Package A has a clear name, publisher, repository, recent fictional release, reviewed lockfile update, and no known issue in the supplied fictional audit note. It is the strongest candidate, but I would still verify official metadata, project fit, version policy, and standard audit evidence before adopting it. Package B has a similar-looking name, no repository, an unclear publisher, and old release metadata. I would avoid it unless trusted sources establish that it is the intended package; an AI suggestion is not evidence.

Package C has identifiable metadata and a repository, but its supplied audit note reports a high-severity issue in version 1.9.0 and says a fix is available in 1.9.2. I would not adopt the affected version. I would investigate the advisory, confirm the patched release and compatibility, then update and review the lockfile under project policy before considering it. For all candidates, pinning cannot be judged from package metadata alone; the project lockfile and dependency policy matter. All three are fictional.

## Use the Secrets Scanner

For the exercise snapshot, I would scan only the fictional files using the app’s Secrets Scanner. The expected items to review are the hardcoded key in `app.js` and the token-like value in `.env`; a placeholder in `.env.example` should remain a placeholder. This is an expected paper review, not a claim that I ran a scanner or received tool output. I would inspect any finding, remove secret values from source, keep the local file ignored, and avoid copying findings that reveal credentials into logs or notes.

The scanner is one check, not proof that no secret exists. A clean result would still need file review and safe handling. Real secrets must stay out of source, logs, and commits because they can be copied into histories, build artifacts, or shared records and may grant access. No real environment file, credentials, network scan, or third-party package is involved.

## What a strong answer shows

- A hardcoded secret is removed, and `.env` is kept local while templates use placeholders.
- Development and production credentials are separate.
- Exposure response prioritizes revoke/rotate and the official incident procedure.
- Package identity, maintenance, pinning, and audit evidence are considered separately.
- Scanner discussion is clearly presented as a paper expectation, not an actual result.
