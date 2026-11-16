# Week 11 · Day 2: Choose Hosting That Fits Your App

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- The difference between static hosting, serverless functions, and managed servers
- How to match an app's actual needs to a hosting model
- What to compare in pricing, limits, regions, support, and deployment workflow
- Why the simplest suitable option is often a better starting point than a complex platform
- How to make a hosting decision that can be revisited as the app grows

---

## 1. Start with what the app needs

Hosting is where your application runs and how users reach it. Choose based on the app's workload and operational needs, not a trend or a claim that one platform is always best.

Before comparing providers, answer:

- Is the app only files delivered to a browser, or does it need server-side code?
- Does it need a database, background jobs, file storage, or scheduled work?
- How much traffic and data do you expect at first?
- What regions, privacy, uptime, or support requirements apply?
- Who will monitor it and respond when it fails?
- What is the acceptable monthly cost and how can spending be limited?

For an early learning project, a small, well-understood setup is usually easier to operate than infrastructure the team does not yet need.

---

## 2. Compare common hosting models

| Model | Common fit | What you still manage |
|---|---|---|
| **Static hosting** | Frontend assets and sites that do not need a continuously running app server | Build output, routes/redirects, domains, caching, and any separate backend/API |
| **Serverless functions** | Event-driven or request-based backend work with modest operational needs | Function limits, cold starts, timeouts, region choices, service integrations, and provider-specific behavior |
| **Managed application server** | A web app that needs a persistent process or a more conventional server environment | Runtime configuration, scaling settings, health checks, logs, patching responsibilities, and costs |
| **Self-managed server/VM** | Teams that need control and can operate the underlying system | Operating-system updates, firewall, process supervision, monitoring, backups, scaling, and incident response |

These are broad categories, not promises. Providers differ, and some products combine several models.

---

## 3. Compare providers with a decision table

For each plausible option, check current official documentation and record:

| Factor | Question |
|---|---|
| **Fit** | Can it run the app's frontend and backend needs? |
| **Limits** | What are the build, runtime, storage, bandwidth, and request limits? |
| **Pricing** | What is free, usage-based, or billed separately? Can you set spending alerts or caps? |
| **Operations** | Who handles runtime updates, availability, logs, and backups? |
| **Data location** | Are available regions compatible with product and policy needs? |
| **Deployment** | Can it build from the repository and provide previews? |
| **Exit path** | How difficult is it to move data and code elsewhere? |
| **Support** | What help is available if the deployment fails? |

Free tiers and pricing change. Verify current official pricing and limits rather than relying on an AI's memory or an old tutorial. Do not enter payment details just to complete this paper exercise.

---

## 4. A beginner-friendly decision path

1. List the app's required pieces: frontend, backend, database, storage, jobs, and integrations.
2. Cross out hosting models that cannot support a required piece.
3. Compare two or three remaining choices using current official documentation.
4. Estimate a realistic small-project cost and identify usage caps or alerts.
5. Choose the simplest option the team can deploy, monitor, and recover.
6. Record tradeoffs and a condition that would make you revisit the choice.

Avoid choosing a platform only because an AI recommends it. Ask for the assumptions behind the recommendation and verify each capability and limit.

---

## 5. Fictional example: StudySprint

StudySprint has a browser frontend, a small API, a managed database, and weekly reminders. The team is learning deployment and expects low initial traffic.

Possible path:

- Use a managed platform that supports the frontend and API, or use static hosting plus a small managed backend if that division is clear.
- Use a managed database rather than running a database on the same small app server.
- Keep reminder scheduling on a service or job mechanism the team understands.
- Compare limits, pricing, region, logs, backups, and previews in current provider documentation.
- Avoid self-managing a virtual machine unless the team has a reason and an owner for operating it.

This is a way to reason, not a product endorsement. A real decision depends on current requirements and verified provider terms.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Hosting provider** | A service that runs or delivers application components |
| **Static hosting** | Serving prebuilt files without a continuously running app server |
| **Serverless function** | Provider-managed code run in response to requests or events |
| **Managed server** | A provider-run application environment with some infrastructure tasks handled for you |
| **Usage-based pricing** | Charges tied to resource consumption or requests |
| **Region** | A geographic location where a provider operates infrastructure |
| **Exit path** | The practical effort needed to move the app or data to another service |

---

## Practice / Exercise (≈35 min): Make a hosting choice on paper

**Goal:** Compare hosting models for a fictional app without creating accounts, sharing billing details, or deploying.

### Step 1: List requirements (8 min)

For StudySprint, list the frontend, API, database, reminder job, expected early traffic, and who will operate the system.

**Completion check:** You distinguish required components from assumptions.

### Step 2: Eliminate poor fits (8 min)

For static hosting, serverless functions, and managed servers, write one fit and one limitation for this app.

**Completion check:** You do not label one model universally best.

### Step 3: Compare two options (12 min)

Create a two-column table with fit, limits, pricing, region, monitoring, backups, previews, and exit path. Mark unknown items as “verify in current official docs.”

**Completion check:** You do not invent provider capabilities or prices.

### Step 4: State your decision (7 min)

Choose a model for the fictional starting point. Record why it is simplest to operate and what future need would trigger a review.

**Completion check:** The decision includes a tradeoff and a revisit condition.

### Final checklist

- [ ] I can distinguish common hosting models
- [ ] I can list the app's required components before choosing
- [ ] I know to verify current provider pricing and limits
- [ ] I considered operations, support, and exit path—not just initial cost
- [ ] I can state assumptions and revisit conditions

---

## Quiz (answers at the bottom)

1. What kind of app is a natural fit for static hosting?
2. Name one operational concern specific to serverless functions.
3. Why might a beginner avoid self-managing a server at first?
4. What should you verify about a free tier?
5. Why compare an exit path?
6. Does an AI recommendation establish that a provider meets your needs?
7. What should a hosting decision record besides the selected model?

<details>
<summary>Answers</summary>

1. A site made of prebuilt browser assets that does not require a continuously running application server.
2. Examples: limits, timeouts, cold starts, regions, or provider-specific behavior.
3. It adds responsibility for updates, monitoring, security configuration, backups, scaling, and incidents.
4. Current limits, pricing, included services, and any conditions that could create charges.
5. It helps you understand the effort and risk of moving if requirements or costs change.
6. No. Verify capabilities, limits, and terms in current official documentation.
7. Assumptions, tradeoffs, cost controls, and a condition that would trigger reconsideration.

</details>

---

## Your notes template

```text
Today I learned:
-
The app components I need to host:
-
The hosting model I would investigate first:
-
An unknown I must verify in current documentation:
-
```

**Tomorrow:** Connect a repository to a deployment workflow and understand automatic releases, previews, and basic CI checks.
