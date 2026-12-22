-- One-time migration for the existing portfolio database. All edits are atomic.
begin;
update public.admins set full_name='Omar Adham',email=u.email,auth_user_id=u.id from auth.users u
 where admin_id=1 and auth_user_id is null and u.id=(select id from auth.users where email='OWNER_EMAIL_HERE') and u.email='OWNER_EMAIL_HERE';
do $$ begin if not exists(select from public.admins where auth_user_id=(select id from auth.users where email='OWNER_EMAIL_HERE') and role='super_admin') then raise exception 'Admin not linked'; end if; end $$;
create function public.portfolio_is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.admins where auth_user_id=auth.uid() and role='super_admin')
$$;
revoke all on function public.portfolio_is_admin() from public;
grant execute on function public.portfolio_is_admin() to authenticated;
alter table public.categories add column published boolean not null default true, alter column slug set default gen_random_uuid()::text;
alter table public.tools add column published boolean not null default false, add column position integer not null default 0;
alter table public.projects add column published boolean not null default false, add column position integer not null default 0,
 add column alt text, add column technologies text, add column video text, add column wide boolean not null default false,
 alter column slug set default gen_random_uuid()::text, alter column admin_id set default 1;
update public.projects set status='draft' where status='published';
create function public.portfolio_status() returns trigger language plpgsql set search_path='' as $$
begin
 if new.published then
  if not exists(select 1 from public.categories where category_id=new.category_id and published) then raise exception 'Publish the category first'; end if;
  new.status='published';
  new.published_at=coalesce(new.published_at,now());
 else
  new.status='draft';
 end if;
 return new;
end $$;
create trigger portfolio_sync before insert or update on public.projects for each row execute function public.portfolio_status();
alter table public.projects add constraint published_content check(not published or (length(trim(title))>0 and coalesce(length(trim(description)),0)>0 and coalesce(length(trim(thumbnail_url)),0)>0 and coalesce(length(trim(alt)),0)>0));
create view public.portfolio_projects with(security_invoker=true) as select project_id id,title,description,category_id,thumbnail_url image,alt,technologies,case_study_url link,video,wide,position,published from public.projects;
create view public.portfolio_categories with(security_invoker=true) as select category_id id,name title,display_order as position,published from public.categories;
create view public.portfolio_skills with(security_invoker=true) as select tool_id id,name title,icon_url image,position,published from public.tools;
create table public.portfolio_services(id uuid primary key default gen_random_uuid(),title text unique not null check(trim(title)<>''),image text not null check(trim(image)<>''),alt text not null check(trim(alt)<>''),position int not null default 0,published boolean not null default false);
create table public.portfolio_gallery(id uuid primary key default gen_random_uuid(),title text not null check(trim(title)<>''),image text not null check(trim(image)<>''),video text,position int not null default 0,published boolean not null default false);
create table public.portfolio_profile(id int primary key default 1 check(id=1),headline text not null,tagline text not null,email text not null,prompt text not null,hero text not null,portrait text not null,interior text not null,behance text,linkedin text,instagram text,position int default 0,published boolean not null default true);
-- Restrict management and public reads on the source tables as well as their views.
do $$
declare t text; p record;
begin
 foreach t in array array['projects','categories','tools','portfolio_services','portfolio_gallery','portfolio_profile'] loop
  execute format('alter table public.%I enable row level security',t);
  for p in select policyname from pg_policies where schemaname='public' and tablename=t loop
   execute format('drop policy %I on public.%I',p.policyname,t);
  end loop;
  execute format('create policy published_read on public.%I for select to anon,authenticated using (published)',t);
  execute format('create policy owner_manage on public.%I for all to authenticated using ((select public.portfolio_is_admin())) with check ((select public.portfolio_is_admin()))',t);
 end loop;
 foreach t in array array['projects','categories','tools','portfolio_services','portfolio_gallery','portfolio_profile','portfolio_projects','portfolio_categories','portfolio_skills'] loop
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select on public.%I to anon,authenticated',t);
  execute format('grant insert,update,delete on public.%I to authenticated',t);
 end loop;
end $$;
revoke delete,insert on public.portfolio_profile from authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('portfolio-media','portfolio-media',true,25000000,array['image/jpeg','image/webp','image/png','video/mp4','video/webm']);
create policy portfolio_media_upload on storage.objects for insert to authenticated with check(bucket_id='portfolio-media' and (select public.portfolio_is_admin()));
insert into public.categories(name,slug,display_order) values('Photography','photography',6);
insert into public.portfolio_projects(title,description,category_id,image,alt,link,video,wide,position,published) values
 ('Plate','A mobile food ordering experience.',3,'/assets/plate.png','Plate food ordering app','/work/plate','/assets/plate/hover-preview.mp4?v=6',false,10,true),
 ('Dwellix','A real estate website for discovering homes.',2,'/assets/dwellix-home-hero.jpg','Dwellix real estate website','/work/dwellix','/assets/dwellix-hover-preview.mp4?v=8',false,20,true),
 ('Coastline','A portrait on the rocky coastline.',(select category_id from public.categories where slug='photography'),'/assets/coast-wide.jpg','Portrait by the rocky coastline',null,null,true,30,true);
update public.tools set published=true,position=v.pos,icon_url='/assets/software/'||v.icon||'.svg' from (values(1,10,'figma'),(3,20,'adobephotoshop'),(2,30,'adobeillustrator'),(8,50,'react')) v(id,pos,icon) where tool_id=v.id;
insert into public.tools(name,icon_url,position,published) values ('Blender','/assets/software/blender.svg',40,true);
insert into public.portfolio_profile(headline,tagline,email,prompt,hero,portrait,interior) values
 (E'I DESIGN\nPRODUCTS\nTHAT *work* AND\nLOOK IT.','Designer based in Cairo','hello@omaradham.com','Have a project in mind?','/assets/hero.png','/assets/about-portrait.png','/assets/about-interior.png');
insert into public.portfolio_gallery(title,image,video,position,published) values
 ('Dwellix','/assets/dwellix-home-hero.jpg','/assets/dwellix-hover-preview.mp4?v=8',10,true),
 ('Plate','/assets/plate.png','/assets/plate/hover-preview.mp4?v=6',20,true),
 ('Omar in a black hoodie against a deep blue backdrop','/assets/playground/portrait.png',null,30,true),
 ('Omar beside a green vintage car in a sunlit room','/assets/playground/interior.png',null,40,true),
 ('Portrait by the rocky coastline','/assets/playground/coast.png',null,50,true);
insert into public.portfolio_services(title,image,alt,position,published) values
('UI/UX Design','/assets/services/ui-ux.jpg','Dwellix About Us page over a photograph of a cottage',10,true),
('Branding','/assets/services/branding.jpg','Wasla wordmark with desktop and mobile mockups',20,true),
('Game UI','/assets/services/game-ui.jpg','Brain Buddies title screen with bears in a colorful landscape',30,true),
('Front-end','/assets/services/front-end.jpg','Velora product page for a woven leather handbag',40,true),
('AI Visuals','/assets/services/ai-visuals.jpg','Portrait of a person in a black hoodie against a dark blue backdrop',50,true);
commit;
