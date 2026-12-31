-- SELECT only. Wrap as an authenticated feed over a restricted reporting role.
with taxonomy(label, bucket) as (
  values
    ('AI Agents','AI applications'), ('AI Chat Tools','AI applications'),
    ('AI Tools','AI applications'), ('LLMs','AI applications'),
    ('Productivity','Productivity'), ('Developer Tools','Developer tools'),
    ('Engineering & Development','Developer tools'), ('DevOps & Cloud','Developer tools'),
    ('Marketing & Sales','Marketing'), ('Marketing Tools','Marketing'),
    ('Design & Creative','Design'), ('Design Tools','Design'),
    ('Finance','Finance'), ('Finance & FinTech','Finance'),
    ('Education','Education'), ('Lifestyle Apps & Tools','Consumer applications')
), eligible as (
  select id, domain_url from public.public_products where status = 'launched'
), labels as (
  select m.product_id, array_agg(distinct coalesce(t.bucket, 'Other')) as categories
  from public.product_category_map m
  join eligible e on e.id = m.product_id
  join public.product_categories c on c.id = m.category_id
  left join taxonomy t on t.label = c.name
  group by m.product_id
)
select jsonb_build_object(
  'version', 1, 'source', 'Launch', 'complete', true, 'count', count(*),
  'observedAt', to_char(statement_timestamp() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
  'products', coalesce(jsonb_agg(jsonb_build_object(
    'id', e.id, 'url', case when e.domain_url ~* '^https?://[-a-z0-9.]+/?$' then e.domain_url end,
    'aiEvidence', null, 'tools', '[]'::jsonb, 'categories', coalesce(to_jsonb(l.categories), '[]'::jsonb),
    'claimed', null, 'domainVerified', null, 'forSale', null
  ) order by e.id), '[]'::jsonb)
) as feed
from eligible e left join labels l on l.product_id = e.id;
