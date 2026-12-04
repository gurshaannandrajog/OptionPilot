# OPTIONPILOT

## Development Workflow

Bitcoin Market Intelligence & Trading Analysis Platform

OP-WF-001  •  Version 1.1  •  04 December 2026  •  Draft for review

### Revision history

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 04 Dec 2026 | Initial documentation-driven workflow, responsibilities, document versioning, verification and release controls. |
| 1.1 | 04 Dec 2026 | Synchronized renamed calculator document paths and automatic versioned-release guidance. |

## 1. Purpose and responsibilities

Develop OptionPilot in its existing repository through approved, incremental changes. This workflow complements AGENTS.md, the platform SRS, ROADMAP.md and the existing RELEASE_PROCESS.md and DEPLOYMENT_WORKFLOW.md; it does not replace those rules or authorise Git operations.

| Participant / system | Responsibility |
| --- | --- |
| Project owner | Decide requirements, approve specifications, review usability and authorise changes and releases. |
| ChatGPT | Research, discuss product requirements, design algorithms and architecture, draft documents and review implementation evidence. |
| Codex in VS Code | Inspect the local repository, implement approved changes, test, maintain documentation and report deviations. |
| Git / GitHub | Track incremental changes, review pull requests, retain versions and releases; remote source of truth for committed work. |
| Cloudflare Pages | Preview and production deployment using the established configuration. |

## 2. Increment lifecycle

1. Discuss requirements and agree scope; plan the current increment in depth, the next for compatibility, and later increments briefly.
2. Specify design, interfaces, calculations, constraints, test cases and acceptance criteria appropriate to the current work.
3. Owner approves the specification; provide its Markdown source and a focused Codex prompt.
4. Codex reads project rules, verifies the baseline and implements on a feature or iteration branch.
5. Run tests, build and applicable browser checks; report actual results, changed files, defects and limitations.
6. Review requirements coverage, code and user experience; resolve blockers and record deferred work.
7. Obtain explicit release approvals, update records, verify deployment and establish the next stable baseline.

---

## 3. Documentation and version control

The latest approved Markdown specification is authoritative for development. Word documents are formatted review copies of the same issued content. Drafts are not implementation approval; do not silently replace an approved baseline with a draft. Git preserves committed Markdown history; retain each formally issued Word revision separately.

| Active repository path | Purpose |
| --- | --- |
| AGENTS.md | Permanent coding rules; retain all existing safeguards. |
| README.md / CHANGELOG.md | Project overview / implemented software changes. |
| docs/OPTIONCALC_SRS.md | Calculator requirements; preserve separately. |
| docs/PLATFORM_SRS.md | Latest approved platform SRS iteration. |
| docs/ROADMAP.md | Current incremental development plan. |
| docs/DEVELOPMENT_WORKFLOW.md | This workflow. |
| docs/OPTIONCALC_ARCHITECTURE.md | Existing calculator architecture. |
| docs/increments/ | Approved implementation specification per increment; retain calculator V2 recovery specification. |
| docs/analysis-engine/ | Versioned mathematical and analytical specifications, as required. |
| docs/VERIFICATION.md | Test evidence and known limitations. |
| docs/RELEASE_PROCESS.md / docs/DEPLOYMENT_WORKFLOW.md | Existing release, rollback and hosting procedures. |

### 3.1 Issued versions and review copies

- Keep a stable Markdown filename for each document or increment; update it only with approved revisions. Include a document ID, version or iteration, revision date, status and short change summary for formal specifications.
- Store issued Word copies in docs/review-copies/ grouped by document type (srs/, roadmap/, workflow/, architecture/, increments/ and analysis-engine/ as needed). Example: srs/OptionPilot_SRS_Iteration_1.docx and srs/OptionPilot_SRS_Iteration_2.docx. Never overwrite a previously issued historical copy.
- Match Word and Markdown content, version and date at issue. Preserve old requirement IDs; record additions, revisions or retirements. Use Git to recover previous Markdown revisions; do not maintain competing active specifications.
- Keep software releases, SRS iterations, document versions and development increments independent. Do not assign a software release number just because a document changes.
- Living files (PROJECT_STATUS.md, CHANGELOG.md, AGENTS.md and routine verification notes) use Git history; Word snapshots are optional. Archive superseded document families only when necessary. Do not delete existing calculator documents when adding platform documents.

---

## 4. Working with Codex

### 4.1 Standard operating settings

Use GPT-6.2 Medium in ChatGPT for normal planning; the owner manages its thinking effort. Use GPT-6.2 Sol Medium in Codex by default, working locally in VS Code with normal approval controls. Raise Codex reasoning effort when the task explicitly warrants it (for example, critical financial logic, complex migration, architecture or independent audit); return to Medium afterwards. These are project preferences, subject to available models and Plus usage limits, not service guarantees.

### 4.2 Implementation handoff

Keep discussions here and approved specifications in the repository. Transfer the Markdown document and a focused prompt to Codex rather than regenerating or replacing the entire codebase. Codex does not automatically inherit this chat's decisions. ChatGPT can inspect accessible GitHub commits but cannot see uncommitted local edits unless supplied by the owner.

Each implementation prompt identifies the objective, approved document paths and versions, baseline/branch, scope exclusions, permitted operations, verification requirements and required report. Read AGENTS.md, README.md, docs/OPTIONCALC_SRS.md, docs/OPTIONCALC_ARCHITECTURE.md and docs/RELEASE_PROCESS.md before substantial work, together with relevant platform documents. Report conflicts between approved requirements and existing code before introducing material deviations; continue independent safe work where possible.

### 4.3 Local development controls

- Inspect Git status, current branch and relevant diffs before editing. Use a feature or iteration branch, never main. Preserve staged, unstaged and untracked unrelated work. Do not reset, clean, overwrite or reapply patches blindly.
- Modify existing files incrementally; maintain modular math, validation, risk, storage, data feed and UI responsibilities. Preserve user data and existing functionality. Do not introduce unapproved financial assumptions, fabricate market data or expose secrets.
- Run npm test and npm run build; use npm.cmd test and npm.cmd run build on Windows if PowerShell blocks npm.ps1. Add meaningful regression tests for calculation/risk changes and verify relevant UI interactions. Do not mark unexecuted checks as passed.
- Do not stage new changes unless authorised for the task. Do not commit, push, merge, deploy, publish releases or alter tags without explicit approval. Use the configured author identity and never falsify platform-generated attribution.

## 5. Implementation report and review

| Report section | Required evidence |
| --- | --- |
| Baseline and scope | Initial/final branch, commit, staged/unstaged/untracked changes, approved scope. |
| Requirements | Implemented IDs, partial or omitted work, deviations and rationale. |
| Implementation | Added/modified/deleted files, architecture, units, assumptions, migration and limitations. |
| Verification | Actual test counts, build and browser results; failed or unexecuted checks. |
| Next actions | Blockers, deferred improvements, release proposal and rollback points. |

---

## 6. Verification and release gates

Treat implementation completion, verification and release approval as distinct states. Passing tests alone is not proof of financial correctness. Review critical formulas and units against independent expected results, boundary cases, range limitations and data compatibility. For high-risk changes, conduct an independent read-only audit and practical user acceptance checks. Record verified defects separately from risks and deferred enhancements.

| Gate | Completion criteria |
| --- | --- |
| Scope | Approved increment specification and verified development baseline. |
| Implementation | Approved changes complete; unrelated behavior and data preserved. |
| Verification | Relevant regression tests and production build pass; applicable UI checks performed; limitations disclosed. |
| Review | Owner reviews behavior, full diff and report; release blockers resolved. |
| Release | Explicit approval for applicable Git/release actions; CI, preview and rollback points checked. |
| Post-release | Verify deployed version, release record and critical functionality; update project status. |

### 6.1 Git and deployment sequence

Follow the existing RELEASE_PROCESS.md and DEPLOYMENT_WORKFLOW.md. Before committing, inspect the complete intended change set, including staged, unstaged and new files; avoid committing only an obsolete staged patch. Stage only the approved files. Keep package.json and package-lock.json synchronized. Use the existing Git author identity for approved local commits and preserve tags and release history.

With explicit approval, commit on the feature branch, push, open a pull request and review its diff, CI and Cloudflare preview where configured. Obtain approval before merging to main. A package version change merged to main triggers the versioned-release workflow, which tests/builds, creates the immutable version tag if absent, and publishes the GitHub Release. Production deployment remains separate and must be verified independently. Do not manually duplicate an automated release or move an existing tag.

### 6.2 Rollback and recovery

Identify the previous successful production deployment and stable Git release before release. If necessary and approved, roll back the site through Cloudflare deployment history, or restore source through a repair branch and reviewed pull request. Preserve shared history; do not force-push or rewrite tags. Retain released source backups independently. Document the reason for rollback, affected versions and verification after recovery. Application data migration must also have a safe recovery plan; a source rollback alone does not restore browser or database data.

## 7. Current application of the workflow

At issue, Calculator V2 (2.0.0, unreleased) is reported implemented on iteration-2, with final audit corrections complete, 60 automated tests and successful build. The project owner reports manual browser acceptance; Codex did not independently execute it. Release review and production verification remain pending. Retain the current contract input interface; defer simplification to Increment 0. Update PROJECT_STATUS.md after verified milestones rather than treating this dated snapshot as live status.
