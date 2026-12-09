# Flixora

A responsive movie and series discovery website with a Supabase-powered admin panel.

## Included
- Public catalogue with search, genre/language/type filters and sorting
- Movie/series detail modal, trailer and permitted source links
- Supabase email/password admin sign-in
- Admin CRUD: add, edit, delete titles
- Poster upload to Supabase Storage
- SQL schema and starter RLS policies

## 1. Create the Supabase backend
1. Create a new Supabase project dedicated to Flixora.
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. In **Authentication > Users**, create the admin user manually (do not enable public sign-up for an admin-only site).
4. Copy that user's **UID**, then run this SQL in the SQL Editor:
   `insert into public.admin_users (user_id) values ('PASTE-ADMIN-USER-UID-HERE');`
5. Copy the Project URL and publishable (or anon) key from Project Settings > API.

## 2. Connect the website
Open `app.js` and replace:
- `YOUR_SUPABASE_PROJECT_URL`
- `YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY`

The publishable/anon key is intended for browser use. Never put a `service_role` or secret key in frontend code.

## 3. Run locally
Open `index.html` in a browser. For best results, use a local development server or deploy to a static host.

## 4. Publish with GitHub + Vercel
1. Create a GitHub repository named `flixora`.
2. Upload all files and folders from this project.
3. In Vercel, import the repository.
4. Framework preset: **Other**; build command: leave blank; output directory: `.`.
5. Deploy.

## Admin security
The SQL creates a dedicated `admin_users` allowlist. Only user IDs added to that table can manage titles or upload artwork. Keep public sign-up disabled if only you should administer the catalogue. Never expose service-role credentials.

## Content and rights
Only publish posters, metadata, trailers, and streaming/source links that you own, are licensed to use, or are otherwise authorized to distribute. Flixora does not include pirated movie files or unauthorized download links.
