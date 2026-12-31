-- SELECT only. Wrap as an authenticated feed over a restricted reporting role.
with taxonomy(label, bucket) as (
  values
    ('AI Agents','AI applications'), ('LLMs','AI applications'), ('Voice AI Tools','AI applications'),
    ('Productivity','Productivity'), ('Engineering & Development','Developer tools'),
    ('Marketing & Sales','Marketing'), ('Design & Creative','Design'),
    ('Finance','Finance'), ('Education','Education'),
    ('Social & Community','Consumer applications'), ('Entertainment','Consumer applications')
), listed as (
  select distinct app_id from public.public_rocket_acquisition_listings where status = 'for_sale'
)
select jsonb_build_object(
  'version', 1, 'source', 'Rocket', 'complete', true, 'count', count(*),
  'observedAt', to_char(statement_timestamp() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
  'products', coalesce(jsonb_agg(jsonb_build_object(
    'id', a.id, 'url', case when a.website_url ~* '^https?://[-a-z0-9.]+/?$' then a.website_url end,
    'aiEvidence', null, 'tools', '[]'::jsonb,
    'categories', (select coalesce(jsonb_agg(distinct coalesce(t.bucket,'Other')), '[]'::jsonb)
      from unnest(a.categories) as c(label) left join taxonomy t on t.label = c.label),
    'claimed', a.claim_state in ('claimed','domain_verified'),
    'domainVerified', a.claim_state = 'domain_verified',
    'forSale', l.app_id is not null
  ) order by a.id), '[]'::jsonb)
) as feed
from public.public_discoverable_apps a left join listed l on l.app_id = a.id;
