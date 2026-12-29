# Sync Profile details to Supabase

Profile details are stored in the browser first, then upserted to `public.user_profiles` using the current Supabase Auth session. The table's row-level security policies limit each authenticated account to its own row.

## One-time setup

1. Open your Supabase project and go to **SQL Editor → New query**.
2. Paste and run the contents of `supabase-profile-setup.sql`.
3. Return to the app and open **Profile** while signed in. Any pending local profile will be uploaded automatically. Future saves sync automatically when online.

You do not need to enter a UID or run an insert query for each profile. The app sends the signed-in user's UID itself, and Supabase row-level security checks ownership. If the API request cannot reach Supabase, the local profile stays saved and the app shows **Saved offline · Pending sync**.

The profile table includes medical notes and trusted-contact details. Access through the app is restricted by the RLS policies, while project administrators can still inspect database rows in the Supabase dashboard.
