# Worked solution: Week 3 · Day 6: Package Managers and Dependencies — Reuse Code Carefully

This practice asks you to identify dependency artifacts and decide whether a questionable package is worth adding. It is a reading-only exercise, so do not run installs or edit installed package folders.

## Part A: Identify the pieces

`package.json` is the package-manager manifest that declares direct dependencies. In this example, it lists `example-markdown-lib` as a dependency.

`package-lock.json` is the lockfile. It records resolved exact versions and other installation details so later installs can reproduce the dependency tree more consistently.

From the project's perspective, `example-markdown-lib` is a direct dependency because `package.json` names it explicitly. `example-text-lib` is transitive because it is likely required by the markdown library rather than named directly by the project.

The `node_modules/` folder contains generated installed files. It should not be hand-edited or committed. It can be recreated from the manifest and lockfile, and source changes inside it are easily lost or inconsistent across teammates.

## Part B: Map the dependency story

- `package.json` expresses project intent by naming direct dependencies and acceptable version ranges.
- The lockfile resolves the direct and transitive packages to exact versions and installation details.
- `node_modules/` is the generated result visible on disk after a package manager runs.
- The dependency tree can contain packages that are not direct entries in `package.json` because one direct package may depend on another package.
- The lockfile maps that relationship and helps installs agree on the resolved versions.

This separation lets you review what the project asks for, what the package manager resolved and what was generated locally. It also prevents teammates from relying on whichever package happened to be present in someone's folder.

## Part C: Use the dependency checklist

Before adding `super-fast-date-formater`, ask: "Can built-in date behavior or a small, well-understood function solve this specific need?"

In official sources, first check whether a package with this exact spelling is documented and maintained. Then check its current supported versions, publish and update activity, license, security guidance and whether its purpose matches the project.

The unusual misspelling is a provenance concern. It could be an accidental name, an abandoned look-alike or a typosquatted package. Verify it through the registry page and official project repository. Confirm the publisher, repository activity, package ownership and the exact package name before considering installation.

For license, check whether the license permits your intended use and whether adding it creates any license record or notice requirement. For the dependency tree, inspect how many additional packages it brings in and whether any are unnecessary or poorly maintained.

A cautious decision is: "I would not add this package yet because the misspelling raises a name-and-provenance risk, and the need and official maintenance record have not been verified."

Classification:

- Statement a is safe in this lesson: it is explicitly labelled as a reading example and will not be run.
- Statement b is unsafe: `node_modules/` is generated and must not receive manual source fixes.
- Statement c is unsafe: `node_modules/` should not be committed because it is large, machine-generated and reproducible through dependency files.

## What a strong answer shows

- The manifest, lockfile and generated folder are named correctly.
- Direct and transitive dependencies are distinguished.
- The dependency story explains intent, resolution and installation.
- The misspelled package triggers cautious provenance checks.
- The final decision follows the need and maintenance evidence rather than an AI suggestion alone.
