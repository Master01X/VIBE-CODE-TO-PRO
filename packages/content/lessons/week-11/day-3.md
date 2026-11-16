# Week 11 · Day 3: Deploy from Git — Releases, Previews, and CI

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How a repository can be connected to an automated deployment workflow
- The difference between a production deployment and a branch preview
- What a basic continuous integration (CI) check does
- Why deployments should follow reviewed changes and known build steps
- How to plan a release flow on paper before connecting a real provider

---

## 1. What does “deploy from Git” mean?

Many hosting platforms can watch a repository and build or publish a selected branch when changes are pushed. This can reduce manual copying, but it does not make every push safe to release.

A typical flow:

```text
change → commit → review/pull request → automated checks → preview → merge/release → production deploy
```

The exact trigger depends on the platform and repository configuration. Document which branch or release event can affect production and who is allowed to change it.

---

## 2. Production deploys and previews are different

| Deployment type | Purpose | Important boundary |
|---|---|---|
| **Production** | Serve the live application | Changes affect real users and may use production services |
| **Preview** | Review a branch or pull request before release | Must use appropriate non-production data and credentials |
| **Local build** | Check a change on a developer machine | Does not prove the hosted environment is configured correctly |

Preview URLs are useful for reviewing layout and behavior. They are still real hosted environments: do not put secrets or private user data in them, and confirm what services they can reach.

---

## 3. CI checks the change before release

**Continuous integration (CI)** runs automated checks when code changes. A starter pipeline might:

1. Install dependencies according to the lockfile.
2. Run formatting or lint checks.
3. Run type checks or tests.
4. Build the application.
5. Report results for review.

CI is not a security guarantee. A passing build means only that the configured checks passed under their conditions. Start with a few relevant, reliable checks and keep the result visible to reviewers.

---

## 4. Keep deploy permissions and secrets scoped

- Use the hosting provider's official repository integration and current setup guide.
- Give deployment automation only the repository and environment permissions it needs.
- Store production secrets in the provider's approved secret store, not in Git or workflow output.
- Separate preview/staging configuration from production configuration.
- Review changes to deployment workflows and permission settings.
- Avoid printing environment values in logs; report whether a required value exists without displaying it.

For a real setup, follow your provider and organization's current security instructions. Do not copy secret values into a workflow file, PR, or AI chat.

---

## 5. Fictional StudySprint release path

```text
Developer opens a pull request
  → CI runs focused checks and build
  → preview is created with synthetic data
  → reviewer checks diff and preview
  → approved change is merged
  → production deployment runs from the protected release branch
  → owner checks health and logs
```

The team also documents what event triggers production, who can approve it, where secrets are configured, and how to return to a known-good deployment.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Repository integration** | A connection that lets a hosting service read a repository for builds or deployments |
| **Deployment** | Making a built application available in an environment |
| **Preview deployment** | A temporary or separate deployment used to review a proposed change |
| **CI** | Automated checks that run when code changes |
| **Build** | The process of preparing source code and assets for execution or delivery |
| **Protected branch** | A branch with rules that restrict or review changes |
| **Workflow permissions** | The access granted to automated build and deployment jobs |

---

## Practice / Exercise (≈35 min): Draw a release pipeline

**Goal:** Plan a fictional Git-to-hosting flow without connecting a provider or deploying.

### Step 1: Draw the stages (8 min)

Draw the change → review → CI → preview → release → production path for StudySprint. Mark which stages are automatic and which require a person.

**Completion check:** Production is not triggered by an unreviewed change unless the team explicitly chose and documented that policy.

### Step 2: Choose CI checks (8 min)

Select three checks from lint, type check, tests, and build. For each, say what kind of mistake it could catch and what it cannot prove.

**Completion check:** You describe CI as useful evidence, not a guarantee.

### Step 3: Mark environment boundaries (10 min)

For preview and production, list the database type, secret source, and data type. Use placeholders only.

**Completion check:** Preview uses non-production resources and does not contain production secrets.

### Step 4: Add ownership and recovery (9 min)

Write who reviews a workflow permission change, who approves production release, and where the rollback procedure is documented.

**Completion check:** Each consequential action has an owner and a known recovery path.

### Final checklist

- [ ] I can explain a repository-driven deployment flow
- [ ] I can distinguish preview from production
- [ ] I know what CI checks and what it cannot guarantee
- [ ] I can describe where secrets belong and why logs must not reveal them
- [ ] I documented production triggers, permissions, and owners

---

## Quiz (answers at the bottom)

1. Does a push to Git always need to deploy to production?
2. What is a preview deployment for?
3. Name three checks a basic CI pipeline may run.
4. What does a passing CI build prove—and not prove?
5. Where should production secrets be stored for an automated deployment?
6. Why should preview deployments use separate resources and data?
7. Who should review changes to deployment permissions?

<details>
<summary>Answers</summary>

1. No. The production trigger should be deliberate, documented, and protected by the team's review process.
2. To review a proposed branch or pull request before release, using safe non-production configuration.
3. Examples: lint/format, type check, tests, and build.
4. It proves only that configured checks passed under their conditions; it does not prove the app is secure or correct in every situation.
5. In the hosting provider's approved secret store or environment configuration, not in Git or logs.
6. To avoid exposing real user data or allowing test changes to affect production systems.
7. An authorized reviewer who understands the deployment and security requirements.

</details>

---

## Your notes template

```text
Today I learned:
-
The event that may deploy production:
-
The first CI checks I would require:
-
The owner of a deployment permission review:
-
```

**Tomorrow:** Configure production environment variables and secrets without putting values in source control or build logs.
