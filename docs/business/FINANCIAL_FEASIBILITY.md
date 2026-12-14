# Financial Feasibility

Existing frontend and delivery use React, TypeScript, Vite, GitHub and Cloudflare Pages. Candidate extensions include Cloudflare Workers or Node.js, managed PostgreSQL such as Supabase, separate continuous collection where required, and object storage for authorized historical data. Consider future authentication, entitlements and billing, and isolated development, staging and production environments. These are evaluation candidates. No purchase or production architecture is approved.

During Increment 1A, investigate database design and estimate volumes from instrument count, event rates, payload size, retention, indexing and redundancy. Separate feasibility research from production API integration and persistent historical storage in later increments.

Milestone B research drafts are now consolidated as **unverified preliminary leads and estimates** (`CR-024`, `CR-025`, `CR-028`):
- Strategy and readiness: [Build-versus-buy analysis](../research/BUILD_VS_BUY_ANALYSIS.md) (hybrid modular proposal) and [Founder development and funding readiness](FOUNDER_DEVELOPMENT_AND_FUNDING_READINESS.md) (unverified SP-TBI / validation leads).
- Sizing and rights leads: [Database and storage feasibility](../research/DATABASE_AND_STORAGE_FEASIBILITY.md) (preliminary storage/Supabase/R2 estimates) and [Commercial data rights and costs](../research/COMMERCIAL_DATA_RIGHTS_AND_COSTS.md) (illustrative monthly cost scenarios and break-even examples; not vendor quotes or committed budgets).

## Proposed model inputs

Track data licensing and API fees, hosting, database, continuous ingestion and computation, per-free-user and per-paying-user service costs, acquisition and support. Model retail subscriptions, API and institutional revenue separately. Define gross margin, MRR, ARR, ARPU, churn, CAC and LTV consistently and test sensitivities around retention, usage and license minimums. Estimate break-even from recurring contribution margin and fixed obligations. Label all hypothetical numbers as scenarios. Use verified supplier terms and measured usage before budgeting.
