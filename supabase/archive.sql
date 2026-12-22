-- Applied once to the original database. Do not re-run on the live site.
begin;
lock table public.projects,public.tools,public.categories,public.project_tools,public.project_images in share row exclusive mode;
create table private.portfolio_samples_backup as select
(select jsonb_agg(p) from public.projects p where project_id between 1 and 5 and not published and title in ('ShopWave E-Commerce Platform','FitTrack App Redesign','Tasklet Mobile To-Do App','Lumen Coffee Brand Identity','Insightly Analytics Dashboard')) as projects,
(select jsonb_agg(i) from public.project_images i where project_id between 1 and 5) as images,
(select jsonb_agg(j) from public.project_tools j where project_id between 1 and 5) as links,
(select jsonb_agg(t) from public.tools t where tool_id in (4,5,6,7,9,10,11,12,13,14,15) and not published) as tools,
(select jsonb_agg(c) from public.categories c where category_id in (1,4,5) and name in ('Web Development','Branding','Dashboards')) as categories;
alter table private.portfolio_samples_backup enable row level security;
revoke all on private.portfolio_samples_backup from public,anon,authenticated;
do $$ begin if not exists(select from private.portfolio_samples_backup where jsonb_array_length(projects)=5 and jsonb_array_length(tools)=11 and jsonb_array_length(categories)=3 and coalesce(jsonb_array_length(images),0)=(select count(*) from public.project_images where project_id between 1 and 5) and jsonb_array_length(links)=(select count(*) from public.project_tools where project_id between 1 and 5)) or exists(select from public.project_tools where project_id>5 and tool_id in (4,5,6,7,9,10,11,12,13,14,15)) then raise exception 'Backup mismatch'; end if;end $$;
delete from public.projects where project_id between 1 and 5 and not published;
delete from public.tools where tool_id in (4,5,6,7,9,10,11,12,13,14,15) and not published;
delete from public.categories where category_id in (1,4,5);
commit;
