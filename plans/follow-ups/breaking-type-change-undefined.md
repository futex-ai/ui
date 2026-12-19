# The breaking-change rule does not define type breaks

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** Yes.
- **Kind:** Outside the scope.
- **Added:** 2026-12-16, from the branch `calummoore/native-focus-glow`, the check of review finding 2, a problem outside the scope.
- **Location:** `AGENTS.md:126-133` (the section "Status"), `plans/charts-design.md:90`.
- **Reason:** The rule is the same on `origin/main`, and the branch that found the problem changes no repository rule.

- **Terms:**
  - **Release-please:** the tool that makes the npm releases of `@firna/ui` from the Conventional Commits on `main`. A commit type with `!`, such as `feat(theme)!:`, makes the next release a major version.
  - **Type break:** a change of a published TypeScript type that makes code that compiled before fail to compile, with no change at run time.
- **Background:** `AGENTS.md` says: "Mark a breaking change with `!` after the type or scope, for example `feat(focus-ring)!:`, so that the next release is a major version." It does not say whether a type break is a breaking change.
- **Problem:** Past changes marked type breaks both ways:
  - Commit `173d5cd` added a required `charts` key to `SharedUiTheme` with a `BREAKING CHANGE` footer, and it shipped in 2.0.0. `plans/charts-design.md:90` calls it "a typed breaking change, deliberately".
  - Commit `3c3f478` added the required palette key `onSolid` to `SharedUiColors`, a type break for an app that builds a complete palette. It shipped in the minor release 1.8.0.
  - The branch `calummoore/native-focus-glow` first added an optional key to `SharedUiColors`. That failed the typed `keyof SharedUiColors` lookups of two contrast tests, and of app code that indexes a complete palette with such a key. The branch moved the key out of the palette.
  - The semver-ts specification lists "a new optional property is added to the type" as not breaking for a type that users do not construct, at `https://www.semver-ts.org/formal-spec/3-non-breaking-changes.html`. Apps construct `SharedUiColors`, because `SharedUiThemeProvider` accepts a full theme at `src/theme.tsx:238`. For a type that users construct, its list of breaking changes names only a new required property, at `https://www.semver-ts.org/formal-spec/2-breaking-changes.html`. So the specification does not call the failed `keyof` lookups a break.
- **Impact if no action:** Each change of a public type decides the release type again, and an app can get a compile error in a minor release with no changelog warning.
- **Root question:** Which changes of a public type make the next release a major version?
- **Options:**
  - **A.** Adopt the semver-ts rules in `AGENTS.md`: name the type changes that are breaking, such as a new required property in an input type or a narrower type, and the ones that are not. Copy the rules from the two pages that **Problem** gives. Effort: Small.
  - **B.** Treat each type change that can fail a consumer's compile as breaking, also a new optional key of a type that apps index with `keyof`. Cost: more major releases. Effort: Small.
  - **C.** Add an API report, such as API Extractor, that lists the public types and fails the check on a change that the commit type does not mark. Cost: a new tool and a report file in the repository. Effort: Medium.
- **Left out:** Change nothing: the past releases show that the rule gives two answers for the same kind of change.
- **Wider fix:** C. It detects each public type change in the check, so the commit type cannot miss it.
- **Previous examples:** Commits `173d5cd` and `3c3f478`, as **Problem** says.
- **Recommendation:** A. It gives one written answer at a small cost, and C can follow when type breaks recur.
- **Action:** decide after merge, because each option changes a repository rule that sets the version numbers that apps see, so the user must choose.
