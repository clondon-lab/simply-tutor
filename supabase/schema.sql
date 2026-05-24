-- Simply Tutor — Supabase schema
-- Run this in your Supabase SQL editor

-- Profiles table (auto-created on signup via trigger)
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  email text,
  created_at timestamp with time zone default now()
);

-- Daily usage tracking
create table if not exists daily_usage (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  usage_date date not null default current_date,
  analysis_count integer not null default 0,
  unique (user_id, usage_date)
);

-- Row-level security
alter table profiles enable row level security;
alter table daily_usage enable row level security;

-- Profile policies
create policy "Users can view own profile"
  on profiles for select using (auth.uid() = id);

create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);

-- Usage policies
create policy "Users can view own usage"
  on daily_usage for select using (auth.uid() = user_id);

create policy "Users can insert own usage"
  on daily_usage for insert with check (auth.uid() = user_id);

create policy "Users can update own usage"
  on daily_usage for update using (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, full_name, email)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.email
  );
  return new;
end;
$$ language plpgsql security definer;

-- Drop trigger if it already exists to allow re-runs
drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();
