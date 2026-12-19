# Supabase setup for the Ayam Gunting Mahabbah admin dashboard

The dashboard is added on a separate GitHub branch so the live website is not changed yet. These steps connect it to a shared database. You only need the **Project URL** and **publishable/anon key** from Supabase. Never share a database password, service-role key, or secret key.

## 1. Create a Supabase project
1. Open https://supabase.com/dashboard and create a project.
2. In **Project Settings → API**, copy the Project URL and the publishable key (or legacy anon public key).
3. Keep the database password private.

## 2. Create the tables and image bucket
Open **SQL Editor → New query**, paste the complete contents of `supabase-setup.sql`, and run it.

## 3. Create your administrator login
1. In Supabase, open **Authentication → Users → Add user** and create your admin account with your email and a strong password.
2. Copy the user's UUID from the Users page.
3. In SQL Editor, run the following after replacing the UUID:
   ```sql
   insert into public.admin_users (user_id) values ('PASTE-USER-UUID-HERE');
   ```
   This allowlists only that account to manage the website. Do not enable public sign-ups.

## 4. Add the project keys to the website code
In this GitHub branch, open `admin.js` and replace the two placeholder values at the top:
- `SUPABASE_URL` = your Project URL
- `SUPABASE_ANON_KEY` = your publishable/anon public key

The same values will also be needed in `script.js` when the public website is connected to the database. These are public client keys; security comes from the database access policies, not from hiding this key.

## 5. Important before publishing
The admin dashboard can now authenticate and manage menu items/promotions. The public-facing website still needs its existing menu and promotion rendering connected to these tables before changes appear on the customer site. That integration and testing should be completed before merging this branch into `main`.

Dashboard preview path after deployment: `/admin.html`.
