begin;
-- A category is a visibility gate. Preserve each project's independent switch.
alter policy published_read on public.projects using (
 published and exists (select 1 from public.categories c where c.category_id=projects.category_id and c.published)
);
create or replace function public.portfolio_status() returns trigger language plpgsql set search_path='' as $$
begin
 if new.published then
  new.status='published';
  new.published_at=coalesce(new.published_at,now());
 else
  new.status='draft';
 end if;
 return new;
end $$;
commit;
