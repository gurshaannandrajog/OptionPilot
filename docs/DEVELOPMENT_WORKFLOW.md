# OPTIONPILOT

## Development Workflow

Bitcoin Market Intelligence & Trading Analysis Platform

OP-WF-001  •  Version 1.3  •  14 December 2026  •  Working revision

### Revision history

| Version | Date | Summary |
| --- | --- | --- |
| 1.0 | 04 Dec 2026 | Initial documentation-driven workflow, responsibilities, document versioning, verification and release controls. |
| 1.1 | 04 Dec 2026 | Synchronized renamed calculator document paths and automatic versioned-release guidance. |
| 1.2 | 11 Dec 2026 | Added change capture and approval, Brownfield design, traceability, selective TDD, independent verification and engineering learning. |
| 1.3 | 14 Dec 2026 | Added extended execution batches and persistent verification checkpoints. |

## 1. Purpose and responsibilities

Develop OptionPilot in its existing repository through approved, incremental changes. This workflow complements AGENTS.md, the platform SRS, ROADMAP.md and the existing RELEASE_PROCESS.md and DEPLOYMENT_WORKFLOW.md; it does not replace those rules or authorise Git operations.

| Participant / system | Responsibility |
| --- | --- |
| Project owner | Decide requirements, approve specifications, review usability and authorise changes and releases. |
| ChatGPT | Research, discuss product requirements, design algorithms and architecture, draft documents and review implementation evidence. |
| Codex in VS Code | Inspect the local repository, implement approved changes, test, maintain documentation and report deviations. |
| Git / GitHub | Track changes, review pull requests and retain committed revisions and releases. Inspect the working tree for local revisions before using remote copies. |
| Cloudflare Pages | Preview and production deployment using the established configuration. |

## 2. Increment lifecycle

1. **Elicit and capture.** Ask what outcome the owner needs and why. Record change requests, preserving the original intent and scope. Plan the current increment in depth, the next for compatibility and later increments briefly.
2. **Analyse requirements.** Check feasibility, dependencies, baseline conflicts, constraints and ambiguities. Record consequential questions and obtain the owner's decisions.
3. **Specify and approve.** Give requirements stable IDs, define measurable acceptance criteria and state exclusions. Record the owner's approval and the exact Markdown revision before implementing the affected change. Reconfirm approval if design or feasibility changes the agreed behavior.
4. **Design at two levels.** Describe component responsibilities, boundaries, data flow and major interactions in the architecture. Specify detailed interfaces, algorithms, state transitions, failure handling and storage formats in the increment specification or a justified design document.
5. **Assess Brownfield impact and record decisions.** Inspect the current branch, callers, persisted formats, saved templates and supported input paths. Identify legacy and regression risks, migration and rollback needs, and alternatives. Record significant architectural decisions and their approval status in ADRs.
6. **Plan tests and traceability.** Map approved requirements to acceptance criteria, design or code areas, cases and expected results before coding. Include applicable boundaries, failures, compatibility and regression checks. Pass the approved Markdown and a focused implementation prompt to Codex.
7. **Implement selectively test-first.** Work incrementally on a feature or iteration branch. Use Red–Green–Refactor where suited and record the evidence or a meaningful exception.
8. **Verify and audit.** Run tests, build and applicable browser checks. Review coverage against the approved specification in a distinct pass using observed evidence. Record gaps, failures and limitations.
9. **Validate with the owner.** Review representative user workflows, the diff and outcomes. Record acceptance, requested changes or deferrals. Resolve release blockers.
10. **Review learning and release readiness.** Record lessons and update register, traceability, verification and project status. Obtain explicit release approvals, verify deployment after an approved release and record the next stable baseline.

### 2.1 Requirements clarification and approval

Use the change register for captured stakeholder requirements and engineering proposals. Only a measurable specification with recorded owner approval establishes the implementation baseline. Record the approved revision, decision date and affected requirement IDs. Preserve previous approved versions and keep suggestions in the register until approved.

For each consequential ambiguity, record the question, viable alternatives, trade-offs, recommendation and rationale, and expected effects on requirements, architecture or tests. Batch related questions where practical. Record the owner's chosen answer and date, linking to the change request and the revised specification or ADR. Defer affected coding while material decisions are open. Use judgment for minor, reversible details and report any material assumption.

### 2.2 Development context and test-driven development

Greenfield development starts with a new system. Brownfield development extends an existing system with established behavior, data, interfaces and deployment constraints. OptionPilot is Brownfield. Test-driven development (TDD) is a development and testing practice applicable in either context. Specification-driven development uses approved behavior and acceptance criteria to guide design, implementation and review.

Use TDD where it gives useful feedback, especially for deterministic geometry, financial logic, state transitions, storage migration and business rules. In Red, run a focused test and record the expected failure where practical. In Green, implement the smallest correct change and run the test. In Refactor, improve structure as needed and rerun relevant regressions. Evidence should identify the check and observed result at each applicable step. For documentation-only changes or behavior better evaluated through another method, record the exception and the checks actually used. Artificial failing tests add no evidence.

---

## 3. Documentation and version control

Maintain Markdown documentation as the persistent project knowledge base. Document high-impact architecture and financial definitions before dependent implementation, batch related strategic and methodological changes at appropriate milestones, and record implementation changes, defects and verification evidence when completed. Distinguish proposed, approved, experimental, implemented, verified and deferred decisions. Avoid duplicate documents and unnecessary revisions. The latest approved Markdown specification is authoritative for development. Word documents are formatted review copies of the same issued content. Drafts are not implementation approval; do not silently replace an approved baseline with a draft. Git preserves committed Markdown history; retain each formally issued Word revision separately.

| Active repository path | Purpose |
| --- | --- |
| AGENTS.md | Permanent coding rules; retain all existing safeguards. |
| README.md / CHANGELOG.md | Project overview / implemented software changes. |
| docs/OPTIONCALC_SRS.md | Calculator requirements; preserve separately. |
| docs/PLATFORM_SRS.md | Latest approved platform SRS iteration. |
| docs/ROADMAP.md | Current incremental development plan. |
| docs/DEVELOPMENT_WORKFLOW.md | This workflow. |
| docs/OPTIONCALC_ARCHITECTURE.md | Existing calculator architecture. |
| docs/PLATFORM_ARCHITECTURE.md | Platform high-level design and boundaries. |
| docs/increments/ | Approved implementation specification per increment; retain calculator V2 recovery specification. |
| docs/analysis-engine/ | Versioned mathematical and analytical specifications, as required. |
| docs/decisions/ | Architecture Decision Records (ADRs) when a significant decision warrants one. |
| docs/REQUIREMENTS_CHANGE_REGISTER.md | Living intake, analysis and approval record for proposed changes. |
| docs/ENGINEERING_JOURNAL.md | Learning entries for substantial milestones. |
| docs/VERIFICATION.md | Test evidence and known limitations. |
| docs/RELEASE_PROCESS.md / docs/DEPLOYMENT_WORKFLOW.md | Existing release, rollback and hosting procedures. |

### 3.1 Issued versions and review copies

- Keep a stable Markdown filename for each document or increment. Update the approved baseline only after approval and label drafts clearly. Include a document ID, version or iteration, revision date, status and short change summary for formal specifications.
- Store issued Word copies in docs/review-copies/ grouped by document type (srs/, roadmap/, workflow/, architecture/, increments/ and analysis-engine/ as needed). Example: srs/OptionPilot_SRS_Iteration_1.docx and srs/OptionPilot_SRS_Iteration_2.docx. Never overwrite a previously issued historical copy.
- Match Word and Markdown content, version and date at issue. Preserve old requirement IDs; record additions, revisions or retirements. Use Git to recover previous Markdown revisions; do not maintain competing active specifications.
- Keep software releases, SRS iterations, document versions and development increments independent. Do not assign a software release number just because a document changes.
- Living files (PROJECT_STATUS.md, CHANGELOG.md, AGENTS.md, the change register, journal and routine verification notes) use Git history. Word snapshots are optional. Archive superseded document families only when necessary. Do not delete existing calculator documents when adding platform documents.

### 3.2 Design and verification artifacts

- Place low-level design, test plans and measurable acceptance criteria in the increment specification unless complexity warrants dedicated files. Scale detail to impact and reuse existing artifacts. Create folders when there is content to put in them.
- Maintain a Requirements Traceability Matrix (RTM) in the specification or a dedicated file when needed. Link the change ID, approved requirement ID and revision, acceptance criterion, design or code area, planned check, actual evidence and coverage status. Review each link from requirement to test and from test back to requirement.
- For a significant architectural decision, write an ADR with a stable ID, status, date, context, alternatives, decision or recommendation, rationale, trade-offs, consequences and linked requirement or change IDs. Record approval and link superseding decisions when the design evolves.
- Record actual verification in `VERIFICATION.md` or a linked increment report. Include baseline, environment, check or scenario, expected and observed results, coverage gaps and evidence references. Keep owner validation and release approvals traceable to the reviewed revision.

---

## 4. Multi-model AI optimization and context management

### 4.1 Resource-aware model allocation

OptionPilot uses a multi-model development workflow across available tools (currently ChatGPT Plus, Codex, and Gemini through Antigravity), subject to actual usage limits and model availability. Do not assume access to paid Claude models or interchangeable usage allowances.

- Match agent, model, and reasoning effort to task complexity, demonstrated capability, risk, and available quota.
- Prefer the lowest reasoning effort sufficient for reliable completion; reserve stronger reasoning for high-impact architecture, complex defects, financial validation, and high-risk reviews.
- Use different agents to expand development capacity rather than duplicating work. Avoid simultaneous modifications to the same working tree; use isolated Git worktrees or branches when genuine parallel implementation is justified.

Every externally prepared agent task should specify:
- **Agent** and **Model**
- **Processing/reasoning effort**
- **Scope** (and explicit exclusions)
- **Required verification**
- **Stopping criteria**

### 4.2 Token-efficient prompting and canonical context

Repository Markdown is the canonical shared project context. Keep prompts concise by referencing applicable requirement IDs, files, and acceptance criteria rather than repeatedly embedding instructions already in `AGENTS.md`, this workflow, or increment specifications. Agents should:

- Read only relevant documentation sections and inspect affected modules/dependencies rather than re-exploring the entire repository.
- Limit unnecessary terminal output and lengthy completion reports.
- Reuse existing research and verification evidence where valid, maintain concise handoff notes, and stop once acceptance criteria are satisfied—without sacrificing correctness or essential requirements.

### 4.3 Risk-based development and financial learning

Replace blanket prerequisites to master all financial concepts before coding with a risk-based assessment across **domain uncertainty**, **cost of correction**, **downstream dependencies**, **reversibility**, and **financial or operational consequences**:

- **High-cost / hard-to-reverse decisions**: require proportionate research, prototyping, and validation before dependent implementation.
- **Low-cost / isolated / reversible features**: may be implemented while learning alongside development and refined later, prioritizing familiar Bitcoin concepts and easily understood features.
- Maintain modular calculation engines, provider adapters, renderer abstraction, versioned contracts, regression tests, and reproducible data lineage to keep correction costs low.

Classify financial and analytical feature maturity explicitly:
1. **Experimental** (must never be presented as validated analytical intelligence)
2. **Technically verified**
3. **Financially validated**
4. **Analytically validated**
5. **Production-ready**

### 4.4 Implementation handoff and local controls

Keep discussions in chat and approved specifications in the repository. Each implementation handoff identifies the objective, approved document paths and versions, baseline/branch, scope exclusions, permitted operations, verification requirements, and stopping criteria.

- Inspect Git status, current branch and relevant diffs before editing. Use a feature or iteration branch, never `main`. Preserve staged, unstaged and untracked unrelated work. Do not reset, clean, overwrite or reapply patches blindly.
- Modify existing files incrementally; maintain modular math, validation, risk, storage, data feed and UI responsibilities. Preserve user data and existing functionality. Do not introduce unapproved financial assumptions, fabricate market data or expose secrets.
- Run `npm test` and `npm run build` (`npm.cmd` on Windows if PowerShell blocks `npm.ps1`) when code or build-affecting files change. Add meaningful regression tests for calculation/risk changes and verify relevant UI interactions. Do not mark unexecuted checks as passed.
- Do not stage new changes unless authorised for the task. Do not commit, push, merge, deploy, publish releases or alter tags without explicit approval. Use the configured author identity and never falsify platform-generated attribution.

### 4.5 Extended execution batches

An execution batch may combine compatible, explicitly approved increments. Keep each increment's approved revision, requirement IDs, work packages and acceptance criteria traceable. Sequence dependencies so that a failed gate can be diagnosed before dependent implementation begins.

At each internal gate, run the required checks, resolve in-scope failures and record completed work, evidence, remaining work and blockers in the engineering journal or the increment's linked verification record. Use these records to resume across context compaction or an interrupted session. Continue automatically within the approved scope once a gate passes.

Bring consequential ambiguities, unresolved blockers and authorization boundaries to the owner. Use a combined independent review and release when compatible with the evidence, risk and owner authorization. Owner acceptance and release approvals continue to apply at their established gates.

## 5. Implementation report and review

Product batches record the primary milestone, ready side tasks, dependencies and gates across the six [product workstreams](increments/increment-01c-workstreams.md). Independent research can proceed while an implementation batch runs. Concurrent writers use separate worktrees.

| Report section | Required evidence |
| --- | --- |
| Baseline and scope | Initial/final branch, commit, staged/unstaged/untracked changes, approved scope. |
| Requirements | Approved IDs and revision, implemented or unimplemented behavior, verified or partially verified coverage, deferrals, deviations and rationale. |
| Implementation | Added/modified/deleted files, architecture, units, assumptions, migration and limitations. |
| Verification | Actual test counts, build and browser results; failed or unexecuted checks. |
| Next actions | Blockers, deferred improvements, release proposal and rollback points. |

---

## 6. Verification and release gates

Verification checks whether the implementation meets the approved specification. Validation checks whether the resulting behavior meets the owner's needs in representative use. Apply risk-based proportional verification:

- **Routine low-risk changes**: implementation-agent checks and relevant tests.
- **Medium-risk changes**: appropriate regression and reference checks.
- **High-risk changes**: targeted independent review where justified.
- **Critical changes**: extensive independent verification when necessary.

Reuse reliable test and benchmark evidence. Do not repeat complete audits merely because another model implemented a correction; re-verify important corrections selectively and investigate low-risk findings only when evidence is insufficient. Automated regression testing remains necessary according to integration risk. Document stopping criteria and avoid indefinite review-remediation cycles. Record confirmed defects, remaining risks, deferred enhancements and any unexecuted audit or acceptance check.

| Gate | Completion criteria |
| --- | --- |
| Scope | Approved increment specification, resolved material questions and verified development baseline. |
| Design and test plan | Proportionate design and Brownfield impact analysis, ADRs where warranted, and traceability to planned checks. |
| Implementation | Approved changes complete; unrelated behavior and data preserved. |
| Verification | Relevant regression tests and production build pass; applicable UI checks performed; limitations disclosed. |
| Validation and review | Owner reviews representative behavior, full diff and report and records acceptance. Release blockers are resolved. |
| Release | Explicit approval for applicable Git/release actions; CI, preview and rollback points checked. |
| Post-release | Verify deployed version, release record and critical functionality; update project status. |

### 6.1 Git and deployment sequence

Follow the existing RELEASE_PROCESS.md and DEPLOYMENT_WORKFLOW.md. Before committing, inspect the complete intended change set, including staged, unstaged and new files; avoid committing only an obsolete staged patch. Stage only the approved files. Keep package.json and package-lock.json synchronized. Use the existing Git author identity for approved local commits and preserve tags and release history.

With explicit approval, commit on the feature branch, push, open a pull request and review its diff, CI and Cloudflare preview where configured. Obtain approval before merging to main. A package version change merged to main triggers the versioned-release workflow, which tests/builds, creates the immutable version tag if absent, and publishes the GitHub Release. Production deployment remains separate and must be verified independently. Do not manually duplicate an automated release or move an existing tag.

### 6.2 Rollback and recovery

Identify the previous successful production deployment and stable Git release before release. If necessary and approved, roll back the site through Cloudflare deployment history, or restore source through a repair branch and reviewed pull request. Preserve shared history; do not force-push or rewrite tags. Retain released source backups independently. Document the reason for rollback, affected versions and verification after recovery. Application data migration must also have a safe recovery plan; a source rollback alone does not restore browser or database data.

## 7. Current application of the workflow

Calculator V2.0.0 is the released baseline. Platform Increment 0, its interaction refinement, and the AUD-001–008 audit remediation are implemented on `feature/platform-increment-0-ui`. The owner approved v3.0.0 Stage A through hosted preview verification. See [project status](PROJECT_STATUS.md) and [verification](VERIFICATION.md) for the current review state and recorded evidence. The [change register](REQUIREMENTS_CHANGE_REGISTER.md) holds strategic/methodological intakes (`CR-016–026`) and pending research topics awaiting Milestone B consolidation.
