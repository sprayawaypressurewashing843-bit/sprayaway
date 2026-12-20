# Spray Away website: Supabase + Vercel setup

What this adds:
- **Quote form → database.** Leads (and up to 4 customer photos) save to Supabase. No email app needed. If anything fails, the form falls back to opening an email, as before.
- **`/leads`**: private page for Paul. Every lead, newest first, with Call / Text / Email / Map buttons and a status (new → contacted → quoted → booked → done / lost). New leads appear live.
- **`/studio`**: private AI video maker. Upload a job photo and get a short Wan AI clip from a free Hugging Face GPU. Clips save to a gallery.

Only `sprayawaypressurewashing843@gmail.com` can open `/leads` and `/studio`. The database rules block everyone else.

## 1. Supabase (about 5 minutes, free)
1. supabase.com → **New project** → name `sprayaway`, region **East US**. Save the database password in your password manager.
2. **SQL Editor** → New query → paste all of `supabase/schema.sql` → **Run**.
3. **Authentication → URL Configuration** → set **Site URL** to your live site address, and add `https://YOUR-SITE/leads` and `https://YOUR-SITE/studio` under **Redirect URLs**.
4. **Project Settings → API** → copy the **Project URL** and the **anon / publishable** key into `config.js`.
   These two values are meant to be public. **Never** use the `service_role` / secret key anywhere on the site.
5. Optional, recommended: **Authentication → Sign In / Providers** → turn off **Allow new users to sign up** after you've logged in once.

## 2. Hosting
- **GitHub Pages (current, free, OK for a business):** works as-is once `config.js` is filled in.
- **Vercel:** Add New → Project → import `sprayaway` → Deploy (no build settings needed). Note that Vercel's free Hobby plan is for non-commercial use; a business site belongs on Pro, or stays on GitHub Pages.

## 3. Test
Send yourself a quote from the site with a photo → open `/leads` → log in with the email link → the lead is there.
