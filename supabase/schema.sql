-- Bohinj houses: run this once in Supabase → SQL Editor.
-- Before running, replace YOUR_EMAIL@example.com at the bottom with your own email.

create extension if not exists "pgcrypto";

-- People allowed to log in (the whitelist)
create table if not exists members (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text not null default '',
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists houses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  host_id uuid references members(id) on delete set null,
  address text not null default '',
  rules text not null default '',
  photo_url text not null default '',
  scene text not null default 'alpine' check (scene in ('alpine', 'coast')),  -- drawn backdrop + default photos
  lat double precision not null default 46.2786,   -- for the weather
  lon double precision not null default 13.8888,
  webcam_url text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- Only shown to guests with an approved, upcoming or current stay
create table if not exists house_secrets (
  house_id uuid primary key references houses(id) on delete cascade,
  key_location text not null default '',
  wifi_name text not null default '',
  wifi_password text not null default ''
);

-- Which houses each person can see (set by the admin). Hosts always see their own house.
create table if not exists house_access (
  member_id uuid references members(id) on delete cascade,
  house_id uuid references houses(id) on delete cascade,
  primary key (member_id, house_id)
);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  house_id uuid not null references houses(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  start_date date not null,          -- arrival day
  end_date date not null,            -- departure day
  guests int not null default 1 check (guests between 1 and 30),
  mode text not null default 'visitors_ok' check (mode in ('visitors_ok', 'alone')),
  note text not null default '',
  join_of uuid references bookings(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'cancelled')),
  decline_reason text not null default '',
  pending_change jsonb,              -- {type: 'edit'|'cancel', start_date, end_date, guests, mode, note, requested_at}
  reminder_sent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date > start_date)
);
create index if not exists bookings_house_dates on bookings (house_id, start_date, end_date);

-- Helpers used by the access rules
create or replace function me() returns uuid
language sql stable security definer set search_path = public as $$
  select id from members where email = lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from members where id = me()), false)
$$;

create or replace function can_see_house(h uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin()
    or exists (select 1 from houses where id = h and host_id = me())
    or exists (select 1 from house_access where house_id = h and member_id = me())
$$;

create or replace function has_secret_access(h uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from houses where id = h and host_id = me())
    or exists (
      select 1 from bookings
      where house_id = h and member_id = me() and status = 'approved' and end_date >= current_date
    )
$$;

-- Row level security: logged-in members may read what they're allowed to see.
-- All writes go through the website's server code (service role), which checks permissions.
alter table members enable row level security;
alter table houses enable row level security;
alter table house_secrets enable row level security;
alter table house_access enable row level security;
alter table bookings enable row level security;

drop policy if exists members_read on members;
create policy members_read on members for select using (me() is not null);

drop policy if exists houses_read on houses;
create policy houses_read on houses for select using (can_see_house(id));

drop policy if exists secrets_read on house_secrets;
create policy secrets_read on house_secrets for select using (has_secret_access(house_id));

drop policy if exists access_read on house_access;
create policy access_read on house_access for select using (is_admin() or member_id = me());

drop policy if exists bookings_read on bookings;
create policy bookings_read on bookings for select using (can_see_house(house_id));

-- Starter data
insert into members (email, name, is_admin)
values ('YOUR_EMAIL@example.com', 'Admin', true)
on conflict (email) do update set is_admin = true;

insert into houses (slug, name, address, scene, lat, lon, webcam_url, sort) values
  ('hisa-1', 'Hiša 1', 'Ribčev Laz 82a, 4265 Bohinjsko Jezero, Slovenija', 'alpine', 46.2786, 13.8888,
   'https://www.whatsupcams.com/en/webcams/slovenia/upper-carniola/bohinj/lake-bohinj-ribcev-laz/', 1),
  ('hisa-2', 'Hiša 2', 'Aurisina Cave 24, 34011 Aurisina (TS), Italija', 'coast', 45.7550, 13.6670,
   'https://www.skylinewebcams.com/webcam/italia/friuli-venezia-giulia/trieste/portopiccolo.html', 2)
on conflict (slug) do nothing;

insert into house_secrets (house_id)
select id from houses on conflict do nothing;
