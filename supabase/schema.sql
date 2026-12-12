-- Apply once through the SQL Editor of your own Supabase project.
-- No passwords, service keys or production data belong in this file.
create table if not exists public.tracker_data (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 data jsonb not null,
 revision bigint not null default 1 check (revision > 0),
 updated_at timestamptz not null default now(),
 constraint tracker_data_shape check (
  jsonb_typeof(data) = 'object'
  and jsonb_typeof(data->'students') = 'array'
  and jsonb_typeof(data->'lessons') = 'array'
  and data ? 'students' and data ? 'lessons'
  and octet_length(data::text) <= 5000000
 )
);
alter table public.tracker_data enable row level security;
alter table public.tracker_data force row level security;
drop policy if exists "Users read only their own tracker" on public.tracker_data;
create policy "Users read only their own tracker" on public.tracker_data
 for select to authenticated using ((select auth.uid()) = owner_id);
revoke all on public.tracker_data from anon, authenticated;
grant select on public.tracker_data to authenticated;
-- Owner comes exclusively from the verified JWT, never a browser parameter.
create or replace function public.save_tracker(p_data jsonb,p_expected_revision bigint)
returns bigint language plpgsql security definer set search_path = '' as $$
declare current_owner uuid := auth.uid(); next_revision bigint;
begin
 if current_owner is null then raise exception 'Authentication required' using errcode = '28000'; end if;
 if p_expected_revision is null or p_expected_revision < 0 then raise exception 'Invalid revision' using errcode = '22023'; end if;
 if p_expected_revision = 0 then
  insert into public.tracker_data(owner_id,data,revision) values(current_owner,p_data,1)
  on conflict (owner_id) do nothing returning revision into next_revision;
 else
  update public.tracker_data set data=p_data,revision=revision+1,updated_at=now()
  where owner_id=current_owner and revision=p_expected_revision returning revision into next_revision;
 end if;
 if next_revision is null then raise exception 'Tracker changed; reload before saving' using errcode = '40001'; end if;
 return next_revision;
end;
$$;
revoke all on function public.save_tracker(jsonb,bigint) from public,anon;
grant execute on function public.save_tracker(jsonb,bigint) to authenticated;
