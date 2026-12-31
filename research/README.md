# Vibe Code Index

Part of the Vibe Code ebook app in `ajmcgr/vibe-code`. The existing TanStack Start SSR deployment builds as a Cloudflare-compatible Nitro worker. The research newsletter uses the ebook’s Beehiiv subscription action. The ebook has no account system, so research editors use invite-only Supabase Auth in the dedicated Index project.

## Source audit · 31 December 2026 UTC

| Source | Read-only query verified | Diagnostic coverage |
| --- | --- | --- |
| Launch | `public_products` restricted to launched records, joined to `product_category_map` and `product_categories` | 11,504 eligible records, 9,866 root URLs eligible for matching |
| Rocket | `public_discoverable_apps` joined to `public_rocket_acquisition_listings` with status `for_sale`. Claim flags use the public claim state. | 12,530 discoverable records, 11,232 root URLs eligible for matching, 139 claimed, 52 domain verified and 1 approved active public listing |

These are diagnostic point-in-time counts from separately executed queries. A completed paired ingestion is required for website figures and the combined deduplicated total. The Launch view includes non-public states. Only the filtered export is within the feed contract.

### Supported measures

The first feed versions cover indexed products after conservative matching, launched Launch records, discoverable Rocket records, claimed and domain-verified Rocket apps, approved public sale listings and mapped categories. The methodology page documents counts, evidence class, sampling and known limitations. Raw source IDs, URLs and records are processed in memory and never persisted by the Index. Observed AI tool labels can be accepted by the contract after provenance is verified. The provided source queries leave these labels undisclosed.

| Deferred measures | Evidence or permission needed |
| --- | --- |
| New monthly products and developer activity | A stable addition event, deletion and restoration semantics, activity event coverage and a documented developer identity policy. App claims currently count apps. |
| AI build verification and tool adoption | Structured build evidence tied to actual use. Product categories, platform labels and tool mentions alone cannot establish how the software was built. |
| Historical growth and category changes | Comparable month-end snapshots. Current-state timestamps do not establish past discoverability, listing status or taxonomy. |
| Revenue and verified traffic | Permission for defined public-safe aggregates, verification rules, sampling and suppression thresholds. No revenue or traffic values are exported. |
| Acquisitions, transaction volume, valuations and monetisation | Permissioned definitions and evidence of completed deals and relevant transactions. Asking prices represent listings. |
| Votes, reviews, clicks and trending activity | Audited event eligibility, retention and bot or internal-traffic filters. |
| Developer and launch geography | Voluntary location with meaningful coverage and privacy thresholds. |

Launch current records marked launched have launch dates reaching back to 25 November 2025. Rocket’s current discovery cohort includes timestamps from 28 September 2026. Both figures describe surviving current records. The earliest reliable historical stock reporting period will be the first successful month-end capture. The project does not compute a composite index score.

## Deployment

1. Select or approve a **dedicated** Supabase project and region. Apply `research/migrations/001_index.sql` to that project only using the Supabase SQL editor or a controlled migration process. Record the applied migration. Keep the default Data API public schema available for the server. The migration revokes anonymous and authenticated access to every Index table and RPC. The index app uses a dedicated server-side secret for PostgREST. Invite editor users manually and disable public signup in the Index project.
2. Configure two HTTPS feeds. Use the audited `research/sources/launch.sql` and `research/sources/rocket.sql` SELECT statements as the feed implementation. Execute each under a dedicated, SELECT-only role that can read those exact projections and columns. Where a view or policy requires elevated access, have the source owner provide a narrow projection that enforces the documented eligibility filter. Return the query’s single `feed` object as JSON. The endpoint must require its own bearer token, use one consistent query snapshot, and return HTTP failure for truncated or incomplete data. Do not expose a privileged database credential or a general SQL API. Source provisioning is outside the website worker.
3. Configure server secrets in the Vibe Code hosting environment. For local development use ignored local configuration. Avoid any variable starting with `VITE_`.

| Server setting | Purpose |
| --- | --- |
| `INDEX_SUPABASE_URL` | Dedicated Index HTTPS Supabase URL, ending in `.supabase.co` |
| `INDEX_SUPABASE_SECRET` | Dedicated project `sb_secret_…` key, server-only |
| `INDEX_SUPABASE_PUBLISHABLE` | Dedicated project `sb_publishable_…` key for server-mediated editor sign-in |
| `INDEX_EDITOR_IDS` | Comma-separated UUIDs of invited Supabase Auth editors |
| `INDEX_LAUNCH_URL`, `INDEX_ROCKET_URL` | HTTPS endpoints for the Launch and Rocket version 1 feeds |
| `INDEX_LAUNCH_TOKEN`, `INDEX_ROCKET_TOKEN` | Separate bearer tokens, scoped to those endpoints |
| `INDEX_JOB_TOKEN` | Random scheduler bearer token, at least 32 characters, shared only with the scheduler |
| `INDEX_PUBLIC_ENABLED` | Set to `true` after validating the initial capture and approving public release |

4. Deploy a review build using the existing Lovable project. Verify that the book, PDF, newsletter and research routes work. Visit `/index/admin` over HTTPS as an invited editor and run ingestion. Cross-check counts, entity matches, source freshness and rendered sample sizes. Leave the public data gate off until the capture is reviewed. Publish the website through its existing Lovable deployment after launch approval.
5. Enable `.github/workflows/research-index.yml` using repository variable `INDEX_INGESTION_ENABLED=true`, variable `INDEX_JOB_URL=https://vibecodebook.org/index/job` and Actions secret `INDEX_JOB_TOKEN`. The workflow attempts at 21:19 and 23:19 UTC. The second attempt covers a missed or failed first run. The daily capture key is unique, and an already captured UTC day skips source ingestion while retrying any outstanding draft generation. A repository workflow failure and the admin ingestion log surface errors. Enable Actions failure notifications for the nominated account. GitHub can skip scheduled runs and disable scheduled workflows in inactive public repositories. Monitor the last successful capture and use the same authenticated POST from an existing monitored scheduler if needed. Missing days retain the latest successful data, with a visible delay notice after 36 hours.
6. After a month closes, the job creates a draft linked to that month's last-day snapshot if it exists. Drafts include the fixed figures and blank editorial sections. Editors fill in the analysis, preview, check approval, and publish from `/index/admin`. Published reports have frozen figures and a permanent link. A correction requires an explicit note, keeps prior copy in the private audit table and exposes the note on the report. Distribution copy becomes available only after publication.

### Version 1 feed shape

```json
{
  "version": 1,
  "source": "Launch",
  "observedAt": "2026-12-31T21:19:00.000Z",
  "complete": true,
  "count": 1,
  "products": [
    {
      "id": "public-product-id",
      "url": "https://product.example",
      "aiEvidence": null,
      "tools": [],
      "categories": ["Productivity"],
      "claimed": null,
      "domainVerified": null,
      "forSale": null
    }
  ]
}
```

This example illustrates the contract and contains no research data. Each row ID must be unique within its feed. Missing flags use null. Return false only where the source can establish a negative result. Unknown fields are rejected. Captures retain methodology version and both source timestamps. A source error, stale feed or source count falling by more than 25% blocks a new capture and records a warning for investigation. The 25% lower-bound guard is operational and can be revised after establishing a production baseline.

### Operations and costs

Public pages are SSR and indexed through `/sitemap.xml`. Drafts and administrative screens are omitted. The website serves aggregate CSV, branded shareable metric and chart PNGs, report-specific PNG social images, and report-specific citation links. The scheduler has a separate credential from editors, and source credentials never enter the browser. Supabase Auth sessions use a secure, HTTP-only cookie with a short lifetime and an explicit editor allowlist verified server-side.

Supabase Free starts at USD 0/month within limits and may pause inactive projects. A new Pro organisation starts at USD 25/month with one Micro covered. Additional Micro compute in an existing paid organisation starts at about USD 10/month before usage. Existing Lovable hosting and GitHub Actions may cover the initial volume within their allowances. Source feed hosting is additional if the platforms cannot serve the feeds on existing infrastructure. Check the actual organisation plan and hosting limits before approving cost. [Supabase pricing](https://supabase.com/pricing)
