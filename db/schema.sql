-- Draft Supabase/Postgres schema. NOT connected to the site yet.
create table profiles (id uuid primary key references auth.users on delete cascade, name text not null, role text not null default 'student');
create table progress (user_id uuid references profiles on delete cascade, room_id int, question_id int, solved_at timestamptz default now(), primary key (user_id, room_id, question_id));
create table exams (id bigint generated always as identity primary key, user_id uuid references profiles on delete cascade, correct int, total int, secs int, taken_at timestamptz default now());
alter table profiles enable row level security;
alter table progress enable row level security;
alter table exams enable row level security;
create policy own_profile on profiles for select using (id = auth.uid());
create policy own_progress on progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_exams on exams for all using (user_id = auth.uid()) with check (user_id = auth.uid());
