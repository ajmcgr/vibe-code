# Vibe Code Index

Part of the Vibe Code ebook app in `ajmcgr/vibe-code`. The existing TanStack Start SSR deployment builds as a Cloudflare-compatible Nitro worker. The research newsletter uses the ebook’s Beehiiv subscription action. The ebook has no account system, so research editors use invite-only Supabase Auth in the existing Alex project.

## Source audit · 31 December 2026 UTC

| Source | Read-only query verified | Diagnostic coverage |
| --- | --- | --- |
| Launch | `public_products` restricted to launched records, joined to `product_category_map` and `product_categories` | 11,504 eligible records, 9,866 root URLs eligible for matching |
| Rocket | `public_discoverable_apps` joined to `public_rocket_acquisition_listings` with status `for_sale`. Claim flags use the public claim state. | 12,530 discoverable records, 11,232 root URLs eligible for matching, 139 claimed, 52 domain verified and 1 approved active public listing |

These are diagnostic point-in-time counts from separately executed queries. A completed paired ingestion is required for website figures and the combined deduplicated total. The Launch view includes non-public states. Only the filtered export is within the feed contract.

### Supported measures

The first feed versions cover indexed products after conservative matching, launched Launch records, discoverable Rocket records, claimed and domain-verified Rocket apps, approved public sale listings and mapped categories. The methodology page documents counts, evidence class, sampling and known limitations. Vibe Coded It submissions are tagged in Launch and included in the Launch cohort. When the public campaign projection is available, each new capture records the campaign subset separately. Raw source IDs, URLs and records are processed in memory and never persisted by the Index. Observed AI tool labels can be accepted by the contract after provenance is verified. The provided source queries leave these labels undisclosed.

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

1. Use the existing **Alex** Supabase project at `https://niddlbnuqnyizzkpacaj.supabase.co`. Migration `vibe_code_index` was applied to Alex as `20261231084608`. For a clean installation elsewhere, `research/migrations/001_index.sql` creates the Index tables and a private runtime registration table. The website uses a publishable API key and the short-lived access token of a separate Supabase Auth account. Existing Auth settings remain as configured for Alex. In the Alex dashboard, create and confirm a machine account with a dedicated email and a random password. Use a separate account for editor sign-in. Register the machine account's UUID as the database owner:

   ```sql
   insert into vibe_index_private.runtime_identity (user_id)
   values ('REPLACE_WITH_MACHINE_ACCOUNT_UUID')
   on conflict (singleton) do update set user_id = excluded.user_id;
   ```

   Only the registered machine account can access Index storage through PostgREST. The site checks its editor UUID allowlist independently. Keep the machine account out of that allowlist and keep its password in the hosting secret store.
2. Configure the Launch and Rocket project publishable keys. The built-in adapters read filtered public fields using GET, page by public record ID and stop on incomplete coverage. They have been tested against both live public APIs. No source deployment is necessary. These point-in-time paginated reads can span multiple database transactions. Use the audited `research/sources/launch.sql` and `research/sources/rocket.sql` statements behind scoped HTTPS endpoints if a transactionally consistent export is needed. For that mode, configure the optional URLs and bearer tokens. Each endpoint must return the query’s single `feed` object and fail for truncated data.
3. Configure server secrets in the Vibe Code hosting environment. For local development use ignored local configuration. Avoid any variable starting with `VITE_`.

| Server setting | Purpose |
| --- | --- |
| `INDEX_SUPABASE_URL` | Alex project URL, `https://niddlbnuqnyizzkpacaj.supabase.co` |
| `INDEX_SUPABASE_PUBLISHABLE` | Alex project `sb_publishable_…` key for the Data API and Auth |
| `INDEX_RUNTIME_EMAIL`, `INDEX_RUNTIME_PASSWORD` | Registered Index machine account credentials, server-only |
| `INDEX_EDITOR_IDS` | Comma-separated UUIDs of invited Supabase Auth editors |
| `INDEX_LAUNCH_PUBLISHABLE`, `INDEX_ROCKET_PUBLISHABLE` | Source project publishable keys for the built-in read-only public adapters |
| `INDEX_LAUNCH_URL`, `INDEX_ROCKET_URL` | Optional HTTPS endpoints for custom version 1 feeds |
| `INDEX_LAUNCH_TOKEN`, `INDEX_ROCKET_TOKEN` | Optional bearer tokens scoped to custom endpoints |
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

Public pages are SSR and indexed through `/sitemap.xml`. Drafts and administrative screens are omitted. The website serves aggregate CSV, Excel workbooks and PDF data tables, plus branded PNG infographics with date-specific social links, Open Graph images and report-specific citation links. The scheduler has a separate credential from editors, and source credentials never enter the browser. The database grants narrowly scoped table and RPC access enforced by row-level security. Supabase Auth editor sessions use a secure, HTTP-only cookie with a short lifetime and an explicit editor allowlist verified server-side.

Reusing Alex avoids a separate Supabase project compute charge. Index traffic and storage count toward Alex’s current plan and quotas. Existing Lovable hosting and GitHub Actions may cover the initial volume within their allowances. The built-in public source adapters use the existing Launch and Rocket projects. [Supabase pricing](https://supabase.com/pricing)


## Combined product catalogue

Migration `003_catalog_insights.sql` adds the combined catalogue capture to Alex under the same restricted runtime role. The earlier Launch-only captures remain stored. Public pages use the combined table. Technologies, tags, supported languages, categories, and platforms are pooled by deduplicated product before counting. Matched products contribute at most once to each label. Vibe Coded It submissions are already present through Launch. Net vote rankings use Launch’s available comparable public counts. Rocket’s observed vote-intelligence scores cite Launch, so they are not added a second time. The daily catalogue capture and the Index snapshot have independent recorded times.
