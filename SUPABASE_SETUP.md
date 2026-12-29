# Supabase login setup

The login page uses Supabase Auth. The browser contains only the project's publishable key; do not put a secret/service-role key in this site.

## 1. Choose how people create accounts

The login page has **Create an account**. To let people use it, leave **Allow new users to sign up** enabled in **Authentication → Settings**. New sign-ups are automatically assigned the `personnel` role by the database trigger in `supabase-setup.sql`; they do not need a manual approval insert. If email confirmation is enabled, they must confirm their email before signing in.

Counsellor and Command roles stay admin-controlled. Do not let users choose these roles during self-registration.

## 2. Create the approval table

Open **SQL Editor**, paste the contents of `supabase-setup.sql`, and run it. This creates the role table, row-level security policy, and automatic Personnel-role trigger. A signed-in person can read only their own approval row.

## 3. Approve accounts

For people who register themselves, the trigger adds their Personnel role automatically. To grant an existing account access, or assign a privileged role, find their UUID under **Authentication → Users** and run:

```sql
insert into public.approved_users (user_id, role)
values ('PASTE-AUTH-USER-UUID-HERE', 'personnel')
on conflict (user_id) do update set role = excluded.role;
```

Allowed roles are `personnel`, `counsellor`, and `command`. Only assign counsellor or command access to people who should see those dashboards. To remove access, delete that person's row from `approved_users`; to remove the account too, delete it from Authentication → Users.

## 4. Allow account confirmation and password reset redirects

In **Authentication → URL Configuration**, add the deployed site's login URL to **Redirect URLs** (for local development, add the local login URL you use, such as `http://localhost:5500/login.html`). This lets account confirmation and password reset links return to the app.

## Scope

This project currently stores demo dashboard content in static HTML and browser storage. The login check controls the app's normal navigation, but static hosting still serves the HTML files to anyone who knows their URLs. Do not put confidential or real health data in this demo. Protecting actual records requires moving those records behind server-side authorization and database row-level security.
