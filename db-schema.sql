create extension if not exists "pgcrypto";

create table app_user (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text,
  created_at timestamptz not null default now()
);

create table medical_document (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_user(id) on delete cascade,
  document_type text not null check (document_type in ('diagnosis_letter', 'physician_note', 'other')),
  file_url text not null,
  uploaded_at timestamptz not null default now()
);

create table receipt (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_user(id) on delete cascade,
  merchant_name text,
  purchase_date date,
  receipt_image_url text not null,
  currency_code text not null default 'USD',
  subtotal_cents integer,
  total_cents integer,
  ocr_status text not null default 'pending' check (ocr_status in ('pending', 'processed', 'failed')),
  review_status text not null default 'needs_review' check (review_status in ('needs_review', 'reviewed', 'finalized')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table receipt_line_item (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references receipt(id) on delete cascade,
  line_index integer not null,
  raw_text text not null,
  normalized_name text,
  brand text,
  quantity numeric(10,2),
  unit text,
  price_cents integer,
  is_gluten_free_candidate boolean not null default false,
  gluten_free_confidence numeric(4,3),
  user_confirmed_gluten_free boolean,
  created_at timestamptz not null default now(),
  unique (receipt_id, line_index)
);

create table counterpart_price_source (
  id uuid primary key default gen_random_uuid(),
  source_name text not null,
  merchant_name text,
  source_url text,
  captured_at timestamptz not null default now()
);

create table item_comparison (
  id uuid primary key default gen_random_uuid(),
  line_item_id uuid not null unique references receipt_line_item(id) on delete cascade,
  counterpart_name text,
  counterpart_brand text,
  counterpart_price_cents integer,
  counterpart_currency_code text not null default 'USD',
  price_source_id uuid references counterpart_price_source(id),
  match_method text not null default 'ai_suggested' check (match_method in ('ai_suggested', 'catalog_match', 'user_entered', 'admin_entered')),
  match_confidence numeric(4,3),
  extra_cost_cents integer,
  user_approved boolean not null default false,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table receipt_processing_event (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references receipt(id) on delete cascade,
  event_type text not null,
  event_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table yearly_report (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_user(id) on delete cascade,
  tax_year integer not null,
  total_extra_cost_cents integer not null default 0,
  report_pdf_url text,
  generated_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, tax_year)
);

create view yearly_verified_extra_cost as
select
  r.user_id,
  extract(year from r.purchase_date)::integer as tax_year,
  sum(ic.extra_cost_cents)::integer as total_extra_cost_cents
from receipt r
join receipt_line_item li on li.receipt_id = r.id
join item_comparison ic on ic.line_item_id = li.id
where r.purchase_date is not null
  and r.review_status = 'finalized'
  and ic.user_approved = true
group by r.user_id, extract(year from r.purchase_date);

create index idx_receipt_user_id on receipt(user_id);
create index idx_receipt_purchase_date on receipt(purchase_date);
create index idx_receipt_line_item_receipt_id on receipt_line_item(receipt_id);
create index idx_item_comparison_line_item_id on item_comparison(line_item_id);
