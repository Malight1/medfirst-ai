-- MedFirst AI: tables for the live dashboard and the WhatsApp bot.
-- Run in the Supabase SQL editor. The server uses the service key; no table is readable from the browser.

create table if not exists check_events (
  id bigint generated always as identity primary key,
  day date not null,
  state text not null,
  syn text not null,
  tier text not null,
  who text not null,
  age text not null,
  lang text not null,
  src text not null default 'web',
  symptoms text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists check_events_day_state on check_events (day, state);

create table if not exists officers (
  email text primary key,
  role text not null check (role in ('national', 'state')),
  state text,
  created_at timestamptz not null default now(),
  check (role = 'national' or state is not null)
);

-- Keyed by a salted hash of the phone number, never the number itself.
create table if not exists wa_sessions (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table check_events enable row level security;
alter table officers enable row level security;
alter table wa_sessions enable row level security;
-- No policies on purpose: only the service key (server side) can read or write.

-- Add an officer (example):
--   insert into officers (email, role, state) values ('officer@example.gov.ng', 'state', 'LA');
--   insert into officers (email, role) values ('epi@example.gov.ng', 'national');
