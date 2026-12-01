# Worked solution: Week 1 · Day 4: Hallucinations

This practice asks you to inspect an AI-written snippet, identify false or unverifiable claims, and apply the same check to a new request. The examples below avoid relying on any specific AI product.

## Task 1: Spot the hallucinations

The first problem is at line 2. The import asks Express to export `sanitizeInput`, but Express does not provide a general input-sanitising function named that way. There is no reason to assume Express can perform the particular removal or validation you need. The import should be challenged and the input handling should be implemented or supplied from a real, reviewed library.

The second problem is line 3. `super-date-formatter-pro` is presented as an actual package, but a package name is not evidence that it exists or is maintained. The package is also unused, so the first fix is to remove the dependency and then decide whether date formatting needs a package at all.

The third problem is line 10. JavaScript strings use `includes()`, not `contains()`. This invented call would raise an error when the route receives the normal search case. The intended result is still unclear, because `q` is not checked before use. A corrected search might look for `i.toLowerCase().includes(q.toLowerCase())`, but this also needs a missing-query check.

The fourth problem is line 11. `results` is already an array of matching strings, so calling `flatten()` is unnecessary. The method is also not standard JavaScript. The array can be returned directly with `res.json(results)`.

Before removing these problems, check the route's missing-input case. If `req.query.q` is undefined, trying to search for it can produce an error or no result. Also consider whether Express's request and response types or the environment's JavaScript version reveal an old or transformed API. Each issue is caught with a different check: run the code, inspect the method in official JavaScript documentation, and verify the package in the package registry.

## Task 2: Hands-on hallucination check

Ask a typical AI: "Write a Node script that reads a JSON file, sorts the items by date, and prints them. Use three helper libraries."

A typical reply may import a JSON-reading package, a date library and a sorting utility even though the script can use Node features and one date method. It may invent an export name for one library or show an outdated import style. For each helper, record a line with:

- Name of package or function.
- Real, fake or unsure.
- Evidence used to decide.
- What code or official documentation would replace it.

Mark the package by searching the registry and official site, not only by trusting the import line. Mark an unfamiliar method by opening Node or library documentation for the exact version installed. If no evidence is available, leave the item "unsure" until you confirm it.

Start a Hallucination Log with five entries across the week. One entry might say: "Invented `contains()` method; caught with a runtime error and confirmed that `includes()` is the standard method." Another might say: "Package name could not be found in the registry; removed it and used built-in functionality." Include the catch and fix, never the model's original text or private project details.

## What a strong answer shows

- All four snippet problems are named accurately.
- The learner distinguishes hallucinations from missing input validation.
- Package names are checked in the official registry before installation.
- Functions and APIs are checked against the installed versions and official docs.
- The hallucination log records evidence and the fix, not just an assertion that the result was wrong.
