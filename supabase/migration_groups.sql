-- Run this in Supabase Dashboard -> SQL Editor
-- Adds groups (e.g. "AI", "Design") as a lightweight tag on notes.
-- No membership/permissions — same trust model as the rest of the board.

alter table notes add column if not exists group_name text not null default 'General';
