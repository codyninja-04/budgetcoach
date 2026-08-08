create extension if not exists "uuid-ossp";

create table user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  updated_at timestamptz default now(),
  display_name text,
  monthly_income integer,
  -- Budget targets (monthly SGD)
  budget_food integer,
  budget_transport integer,
  budget_shopping integer,
  budget_entertainment integer,
  budget_utilities integer,
  budget_other integer,
  -- Goals
  monthly_savings_target integer,
  -- Life context
  employment_status text check (employment_status in ('employed', 'student', 'freelance', 'unemployed')),
  living_situation text check (living_situation in ('own_hdb', 'renting', 'with_parents', 'dorm')),
  has_dependents boolean default false,
  -- Notifications
  telegram_chat_id text,
  daily_nudge_enabled boolean default false,
  daily_nudge_time text default '21:00',
  weekly_report_day text default 'monday',
  -- Onboarding
  onboarding_complete boolean default false
);

create table expenses (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  expense_date date not null default current_date,
  amount numeric not null,
  description text not null,              -- what the user typed or described
  merchant text,                          -- cleaned merchant name
  category text check (category in (
    'food_hawker', 'food_delivery', 'food_restaurant', 'food_groceries',
    'transport_mrt_bus', 'transport_grab', 'transport_petrol',
    'shopping_online', 'shopping_retail',
    'entertainment', 'subscriptions',
    'health_medical', 'personal_care',
    'utilities', 'rent', 'insurance',
    'education', 'investment_savings',
    'family_kids', 'gifts_donations', 'other'
  )),
  -- Source
  logged_via text default 'chat' check (logged_via in ('chat', 'manual', 'csv_import')),
  -- AI processing
  ai_extracted boolean default false,     -- was this parsed from natural language by Claude?
  ai_confidence text check (ai_confidence in ('high', 'medium', 'low')),
  -- Month grouping
  expense_month date generated always as (date_trunc('month', expense_date)::date) stored,
  -- Notes
  notes text,
  is_recurring boolean default false
);

create table chat_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz default now(),
  messages jsonb not null default '[]',   -- [{ role, content, timestamp, extracted_expense? }]
  -- Rolling window — keep last 20 messages for context
  message_count integer default 0
);

create table savings_goals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  name text not null,                     -- 'Japan trip', 'Emergency fund', 'New laptop'
  target_amount integer not null,
  current_amount integer default 0,
  target_date date,
  monthly_contribution integer,
  is_achieved boolean default false,
  notes text
);

create table weekly_reports (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  generated_at timestamptz default now(),
  week_start date not null,
  week_end date not null,
  total_spent numeric not null,
  by_category jsonb not null,
  report_markdown text not null,
  coaching_insights text[],
  was_sent_telegram boolean default false
);

-- Indexes
create index idx_expenses_user_month on expenses(user_id, expense_month desc);
create index idx_expenses_category on expenses(user_id, category, expense_date desc);
create index idx_goals_user on savings_goals(user_id, is_achieved);
create index idx_reports_user on weekly_reports(user_id, week_start desc);

-- RLS
alter table user_profiles enable row level security;
alter table expenses enable row level security;
alter table chat_sessions enable row level security;
alter table savings_goals enable row level security;
alter table weekly_reports enable row level security;

create policy "own_profile" on user_profiles for all using (auth.uid() = user_id);
create policy "own_expenses" on expenses for all using (auth.uid() = user_id);
create policy "own_chat" on chat_sessions for all using (auth.uid() = user_id);
create policy "own_goals" on savings_goals for all using (auth.uid() = user_id);
create policy "own_reports" on weekly_reports for all using (auth.uid() = user_id);

-- Create a profile row automatically when a new auth user signs up, so the app
-- always has somewhere to write onboarding answers.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.user_profiles (user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
