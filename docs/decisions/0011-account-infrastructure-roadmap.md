# ADR-0011 · Online accounts and administration roadmap

Design foundation approved under UX-19–20 · 15 December 2026. Provider selection and implementation require a later specification. Increment 1C supplies local profiles and guest entry. Sign-in and registration are previews.

## Trust boundaries

Treat browser state, account claims, resource identifiers and request values as untrusted. A managed identity provider authenticates the person. A server boundary validates sessions and enforces account and object permissions on every protected request. The browser may tailor navigation to the permission response. Administration has a separate entry, least-privilege roles and administrative MFA enforced at the server boundary. Proposed admin surfaces cover user and role administration, content and translations, feature flags, provider and system health, and aggregated business usage. Access to private financial plans requires a separately justified capability and audit design.

Guest migration needs explicit consent, a preview of the records being moved, ownership checks, conflict resolution and rollback. Use a threat model before selecting session storage, expiration, rotation and reauthentication. Include XSS, CSRF where applicable, request replay, rate limits, account recovery, deletion and operator audit access.

## Evaluation and acceptance

Compare managed identity candidates such as Supabase Auth, Firebase Auth and Clerk against the server platform, MFA and recovery, regional storage and privacy, export and portability, outage behavior, maintenance effort and projected costs. Compare against continuing guest-only operation. Record time-stamped primary documentation and proof of integration in the future evaluation. Keep vendor choice, accounts, credentials and costs outside Increment 1C.

Require acceptance tests covering cross-account read/write denial, role escalation, expired and revoked sessions, MFA enforcement, abuse limits, recovery, deletion and guest migration consistency. Gate admin access on reviewed role and audit requirements before enabling any privileged endpoint.

Treat future billing webhooks as untrusted until verified by a server. Store subscription and credit entitlement in an authoritative server record. Deduplicate provider events and define refund and reconciliation behavior before enabling charge flows. Collect only approved usage events, with contractual retention and permission rules. Pricing, quotas, access tiers and payment provider selection remain future decisions.

Schedule a focused account and security architecture milestone soon after 1C. An implementation batch may run alongside a market milestone after satisfying the security and dependency gates.
