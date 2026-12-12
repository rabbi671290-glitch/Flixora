# Flixora V2 — Movies & Series Platform

A static, mobile-friendly movie catalogue powered by Supabase.

## V2 features
- CineFreak-inspired dark catalogue layout with responsive poster cards.
- Admin entry is hidden from the public header. Open the admin login directly with `https://YOUR-VERCEL-DOMAIN/?admin=1`.
- Supabase Auth + `admin_users` allowlist; only allowlisted accounts can manage titles.
- Add/edit/delete movie and series records, draft/publish, featured and trending flags.
- TMDB metadata importer: paste a TMDB movie/TV URL and provide a TMDB API Read Access Token in the Admin form. It fills title, type, year, rating, language, genres, poster, backdrop, synopsis and YouTube trailer when available. Review all imported data before saving. Other sites may block scraping; arbitrary URLs are not guaranteed to import.
- Trailer playback opens an in-page modal player for supported YouTube/Vimeo/embed links; it does not navigate away. Some providers prohibit embedding.
- User layout controls inspired by iPhone Control Center: reorder Hero/Collection and resize poster cards. Preferences are stored in this browser.

## Deploy / update on Vercel
1. Download and extract this ZIP.
2. Replace the existing files in your GitHub `Flixora` repository with these files (keep `index.html` at the repository root).
3. Commit the changes. Vercel should automatically redeploy from GitHub.
4. Open the site. Public header has no Admin button. Admin login: append `?admin=1` to the site URL.

## Supabase
- Existing project URL and publishable key are already configured in `app.js`.
- Run `supabase/schema.sql` in Supabase SQL Editor. It includes table grants and RLS policies.
- Add each administrator's Auth UID to `public.admin_users`:

```sql
insert into public.admin_users (user_id)
values ('YOUR-AUTH-USER-UUID')
on conflict (user_id) do nothing;
```

- Public visitors can read only published records. Only allowlisted authenticated users can insert, update, delete, and upload artwork.
- If the browser still reports `permission denied for table movies`, check that the logged-in Auth UID exists in `public.admin_users`, then rerun the grants at the end of `schema.sql`. SQL GRANTs do not bypass RLS policies.

## TMDB metadata import
- Create a TMDB account and request an API Read Access Token from the TMDB developer settings.
- In Admin → Add new title, paste a TMDB movie or TV page URL, paste the token, then press **Fetch title details**.
- The token is kept in localStorage on that browser, not written to this repository. For a public production deployment, move TMDB requests to a Supabase Edge Function/server-side proxy and store the token as a server secret instead of relying on browser-side requests.
- Metadata/images are from TMDB and should be attributed/used under TMDB's terms. Import only content you are authorized to use. This site does not host or provide pirated movie files; watch/source links must be lawful and authorized.

## Important
This is a static frontend. Do not put Supabase `service_role` keys, database passwords, or other server secrets in `app.js`. The Supabase publishable key is intended for browser use with RLS enabled.
