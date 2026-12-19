# Supabase setup — Ayam Gunting Mahabbah

The project URL and publishable key have already been added to the website code on the separate `feature/admin-dashboard` branch. The live `main` website remains unchanged until the branch is reviewed and merged.

## 1. Run the database setup SQL

1. Open the [Supabase project](https://supabase.com/dashboard/project/ipfmhkoixlbbtxrialuj).
2. Open **SQL Editor → New query**.
3. Open `supabase/schema.sql` in this GitHub branch and copy the entire file into the SQL Editor.
4. Click **Run**.

This creates:
- `menu_items` and `promotions` tables.
- An `admin_users` allowlist table.
- Row Level Security policies: visitors can read active public content, while only allowlisted admin accounts can manage content.
- The public `site-assets` image bucket, with uploads restricted to allowlisted administrators.

## 2. Create the administrator account

1. In Supabase, open **Authentication → Users**.
2. Choose **Add user** and create the store administrator's email and a strong password.
3. Copy that user's **UUID** from the Users list.
4. Return to **SQL Editor** and run this statement, replacing the placeholder with the UUID:

```sql
insert into public.admin_users (user_id)
values ('PASTE-ADMIN-USER-UUID-HERE');
```

Only users listed in `admin_users` can create, edit, delete, or upload content. Keep the administrator login private. You can also disable public sign-ups under **Authentication → Settings**.

## 3. Open and test the dashboard

After the branch is deployed, open `/admin.html` on the site.

1. Sign in with the administrator email and password.
2. Add or edit a menu item.
3. Add or edit a promotion.
4. Upload an optional JPG, PNG, or WebP image (maximum 5 MB).
5. Open the public website in another tab and confirm that active menu items and the latest active promotion appear.

## Important notes

- The publishable key is designed for browser use. Never put a Supabase secret key or service-role key in website code.
- Starter menu prices and descriptions in the SQL file are sample values; confirm them with the shop owner.
- The existing order queue and stock monitoring are still browser-local demo features. They are not yet shared between devices.
- The branch is separate from `main`; do not merge until the SQL setup and dashboard sign-in have been tested.
