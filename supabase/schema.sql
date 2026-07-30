-- Live Board schema
-- Run this in Supabase Dashboard -> SQL Editor -> New Query

create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null default '',
  body text not null default '',
  doodle_url text, -- canvas drawing, stored as base64 data URL or Supabase Storage URL
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable Row Level Security
alter table notes enable row level security;

-- Anyone logged in can read all notes (shared board)
create policy "Notes are viewable by all authenticated users"
  on notes for select
  to authenticated
  using (true);

-- Users can only insert their own notes
create policy "Users can insert their own notes"
  on notes for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Users can only update their own notes
create policy "Users can update their own notes"
  on notes for update
  to authenticated
  using (auth.uid() = user_id);

-- Users can only delete their own notes
create policy "Users can delete their own notes"
  on notes for delete
  to authenticated
  using (auth.uid() = user_id);

-- Enable realtime on the notes table
alter publication supabase_realtime add table notes;
