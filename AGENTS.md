# Development rules

These rules apply to all work in the OptionPilot repository.

1. **Develop incrementally.** OptionPilot follows iterative and incremental software development. Always modify the existing application; never recreate the project from scratch.
2. **Preserve behavior and data.** Preserve existing calculator features, mathematical formulas, scenario storage, and user data compatibility unless a change is explicitly requested.
3. **Read project documentation first.** Before implementing substantial changes, read `README.md`, `docs/OPTIONCALC_SRS.md`, `docs/OPTIONCALC_ARCHITECTURE.md`, and `docs/RELEASE_PROCESS.md`.
4. **Keep responsibilities modular.** Keep financial calculations, validation, UI, risk management, and storage logic modular.
5. **Cover calculation and risk changes.** Add or update tests for changes affecting calculations or risk outputs.
6. **Verify before completion.** Before declaring work complete, run `npm test` and `npm run build`; report any failures.
7. **Use iteration branches.** Work on feature or iteration branches, never directly on `main`.
8. **Get explicit approval for release actions.** Do not create commits, push branches, merge pull requests, deploy, or publish releases without explicit approval.
9. **Preserve release history.** Do not alter existing Git tags or release history.
10. **Preserve author attribution.** For any explicitly approved local commit, use the repository's existing Git author identity. Do not add AI tool names to commit messages, release notes, or documentation unless technically required. Never falsify platform-generated attribution.
11. **Document material changes.** Document breaking changes, assumptions, and limitations.
12. **Propose release steps at iteration completion.** When an iteration is completed, propose a version bump, pull request, and tagged GitHub Release for rollback.
13. **Trace work to approved requirements.** Identify the approved document revision, requirement IDs and acceptance criteria before implementing substantial behavior changes. Record new requests and proposals in `docs/REQUIREMENTS_CHANGE_REGISTER.md` until the owner approves a measurable specification.
14. **Resolve consequential ambiguities.** Batch related questions with alternatives, trade-offs, a recommendation and its effects on requirements, architecture or tests. Record the owner's answers and defer affected coding until approval. Document material assumptions and proceed with minor, reversible details within approved scope.
15. **Design and assess impact before substantial coding.** Review the current implementation, callers, data formats and compatibility risks. Agree proportionate high-level and low-level design and record significant architectural decisions in `docs/decisions/` with alternatives and consequences.
16. **Plan tests from requirements.** Link requirement IDs to acceptance criteria and planned checks before coding. Include applicable boundaries, failure cases, existing data, regression checks and browser behavior. Preserve calculator outputs, user data and compatibility through Brownfield changes.
17. **Use selective test-driven development.** For suitable deterministic behavior, capture the expected Red failure before implementation where practical, then record Green and regression results after Refactor. Record meaningful exceptions, including documentation work and cases where another verification method fits better.
18. **Audit requirements coverage proportionally.** Compare approved requirements with implementation and actual evidence using risk-based verification (`docs/DEVELOPMENT_WORKFLOW.md`). Reuse reliable test and benchmark evidence; apply targeted independent review for high-risk or critical changes and stop once acceptance criteria are satisfied.
19. **Report decisions and learning concisely.** Explain material trade-offs, assumptions, deviations, limitations and evidence. Record substantial milestones in `docs/ENGINEERING_JOURNAL.md`. Scale documents, design and review to the risk and reuse existing artifacts where practical.
20. **Manage context, AI resources and maturity honestly.** Treat repository Markdown as the canonical context; read only relevant sections, limit noisy terminal output, and avoid simultaneous edits to the same working tree (use isolated worktrees or branches for parallel implementation). Apply risk-based financial learning and never present experimental financial logic as validated analytical intelligence.
21. **Run compatible approved increments in extended batches.** Keep increment and work-package IDs, acceptance evidence and scope gates traceable. Record short repository-local checkpoints with completed checks, remaining work and blockers. Continue through a verified internal checkpoint within the owner's authorization. Escalate consequential ambiguities, unresolved blockers and authorization boundaries. Consolidate separately authorized independent review and release work where appropriate.
