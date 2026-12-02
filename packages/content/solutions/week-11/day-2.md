# Worked solution: Week 11 · Day 2: Choose Hosting That Fits Your App

This practice compares hosting models for fictional StudySprint and records a decision that can be revisited. This is one reasonable paper choice; current provider features, pricing, and limits still need verification before a real deployment.

## Step 1: List requirements (8 min)

StudySprint needs a browser frontend, a small API for study plans, a managed database, and a weekly reminder job. Early traffic is expected to be modest, but that is an assumption rather than a measured forecast. Someone on the team must own deployment, monitoring, database backup, and responding if the app stops working.

The database and scheduled reminder are required components; a large-scale platform or custom infrastructure is not a requirement. The team should confirm whether the API can run as request-based functions or needs a persistent process, and what scheduling mechanism the chosen host supports. It should also identify privacy, region, cost, and availability needs. Writing these down before comparing providers prevents a platform’s feature list from defining the product scope.

## Step 2: Eliminate poor fits (8 min)

Static hosting fits the frontend assets, but alone it cannot run the API, connect securely to the database, or schedule reminders. It could still be part of a design paired with a backend. Serverless functions may fit the modest API and event-driven work, but the team must understand timeouts, scheduled-job support, cold starts, and provider-specific limits.

A managed application server can run a conventional API process and may make background work easier to reason about, but it requires runtime configuration, health checks, and cost monitoring. A self-managed server would add operating-system patching, firewall, backups, and incident responsibilities without an identified need. None is universally best; the poor fit is the option whose required capability or operational owner is missing.

I would record the missing capability before rejecting an option, so the decision can be reconsidered if the product requirements change. A hosting model that needs an unowned operational task is not a good fit today.

## Step 3: Compare two options (12 min)

I compare static hosting plus a managed API/database with a single managed application platform plus a separate managed database. For both, fit and deployment workflow need to support the browser app and API; reminder scheduling must be explicitly verified. Limits include build, runtime, request, database connection, and job constraints. Pricing, region, monitoring, backup responsibilities, preview support, and data export or exit path are unknown until checked in current official documentation.

I do not invent provider prices or claim either option has a particular free tier. The comparison marks unknown fields “verify in current official docs.” Static plus managed services can divide responsibilities clearly but creates multiple service boundaries. A single managed app platform may be simpler initially but could have limits or stronger dependence on one provider. The project operator’s ability to support each option matters as much as the hosting model.

## Step 4: State your decision (7 min)

For a fictional starting point, I would investigate a managed application platform for the small API and frontend, with a separate managed database and a supported scheduled-job mechanism. It reduces server-operation work for a beginner team while keeping the database service distinct. This is not a provider endorsement; I would verify current runtime, scheduling, region, pricing, backup, monitoring, and exit details before choosing.

The tradeoff is some dependence on the platform’s deployment model and limits. I would revisit the choice if reminder scheduling is unsupported, traffic or connection use exceeds verified limits, cost controls are inadequate, or the team needs a different data region. The decision is a paper plan, with no account, billing details, or deployment.

The next step is a documentation review, not a signup: confirm the unknowns and ask the service owner to approve the operational responsibilities.

## What a strong answer shows

- Required components and assumptions are listed before selecting hosting.
- Each hosting model has a fit and a limitation for this application.
- Provider-specific unknowns are marked for current official documentation.
- The choice includes an operational tradeoff and a revisit condition.
- No price, provider capability, or deployment result is invented.
