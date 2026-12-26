# FANORA
18+ creator platform (test MVP). No payments. Use non-explicit test content only.

1. Create a new Supabase project, open SQL Editor, run `supabase/schema.sql` once.
2. Put the project URL and publishable key in `config.js`.
3. GitHub repo > Settings > Pages > Deploy from branch > main / root.
4. Supabase > Authentication > URL Configuration: set Site URL to your Pages address.
5. Sign up as creator, then in Table Editor > profiles set `verified` to true for your test account.
   In a real launch, verified must only be set after professional ID and age checks.
