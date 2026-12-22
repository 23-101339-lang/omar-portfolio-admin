# Omar Adham • Portfolio and admin

- Public website https://omaradham.page.gd/
- Admin https://omaradham.page.gd/admin
- The same Supabase project powers both pages. Sign in with the existing portfolio Auth user. No password is included.

## Development

Use Node 22 with npm. Run `npm ci`, then `npm start`. Open the URL printed by Vite and append /admin for the dashboard. Run `npm run build` for production. Deploy the contents of dist to the site root, including .htaccess for deep links. Upload the assets before replacing index.html.

## Editing

The overview counts actual projects and categories. Use the sidebar to manage projects, categories, services, skills, gallery items and site settings. Use Disable or Enable on projects, categories, services, skills and gallery rows. New records start disabled. Site settings remain active because the public site requires a profile. Use a smaller display order to move an item up. A disabled category hides its projects without changing their individual switches. Run visibility.sql after migration.sql and archive.sql only when reconstructing the original installation. All three are already applied on the live project. Reassign linked projects before deleting a category.

Images accept a local /assets/ path, HTTPS URL or a file upload. Uploaded files are public even for draft records. Deleting a content record keeps its file in Storage to avoid breaking other references. The original Plate and Dwellix image paths select the designed previews. Replacing a path switches to a standard cover. The built-in case studies use /work/plate and /work/dwellix. Use HTTPS for external projects. The detailed Plate layouts, decorative animations and navigation remain in React.

Site settings control four headline lines, the location line, contact email, footer prompt, social links and About photos. Use *word* for the headline accent. Keep lines short. The frontend fetches published content at page load and on window focus. Reload after a change if the site is already open.

## Supabase

The existing project has already been migrated. Do not run the migration again. The SQL file documents the one-time changes to the original tables and assumes the original IDs, enums, and policies. The owner lookup is parameterized in this shareable copy. Create and manage accounts only in Supabase Authentication. Ownership requires a matching super_admin row in admins linked to the Auth UUID.

- src/database.js holds the project URL and publishable key. Public requests use anonymous REST reads. Admin uses the Supabase JS client for email/password Auth, session restoration, database writes and Storage.
- src/Admin.jsx checks portfolio_is_admin before mounting the protected workspace. RLS on the underlying tables independently enforces permissions. The projects, categories and skills views run with the caller's permissions.
- src/main.jsx loads published content. src/PlaygroundGallery.jsx renders gallery records. The five old sample projects, unused sample tools and categories were moved into a private backup. Active project records are Plate, Dwellix and Coastline. Project descriptions, technologies and categories stay in the editor. Public cards keep their original artwork and title.
- Database checks ran under anon and authenticated roles, including a non-admin and the linked owner. Test records were rolled back.

## Testing the dashboard

1. Visit /admin/projects logged out. Sign in at the redirected login page. Refresh to demonstrate the session.
2. Create a category and add a project with the Enabled option off. Show that the public page excludes it.
3. Enable and edit the project, switch to the public tab and verify the update.
4. Show skills, services and gallery editing. Delete only your demonstration records, ending with the category.
5. Show RLS policies in Supabase without displaying passwords or private keys. Sign out and retry the protected URL.
