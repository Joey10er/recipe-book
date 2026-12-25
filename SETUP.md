# Turning on accounts and AI clean-up

GitHub Pages can only hand out files, so logins, saved recipes and the AI key
live in Supabase, a hosted database. Until you finish step 5, the site keeps
working as it did before, with no login.

## 1. Create the database
1. Sign up at https://supabase.com and create a project on the free plan.
2. Open **SQL Editor**, paste in all of `supabase/schema.sql`, and click **Run**.

## 2. Turn off open sign-ups
In **Authentication**, find the sign-up settings and turn off **Allow new users to sign up**.
Leave the **Email** provider on. Accounts can then only be made with your invite code.

## 3. Add your secrets
1. Get a Claude API key at https://platform.claude.com. It is billed separately from a
   Claude subscription. Set a low monthly spend limit there.
2. In Supabase, open **Edge Functions > Secrets** and add:
   - `ANTHROPIC_API_KEY`: your key
   - `INVITE_CODE`: a long phrase to give your friends

Never put either one in the code. This repo is public.

## 4. Add the two functions
In **Edge Functions**, choose **Deploy a new function > Via Editor**, twice:

| Name (must match exactly) | Paste in | "Verify JWT" setting |
|---|---|---|
| `sign-up` | `supabase/functions/sign-up/index.ts` | Off |
| `clean-recipe` | `supabase/functions/clean-recipe/index.ts` | On |

## 5. Connect the site
Copy the **Project URL** and the **publishable key** (`sb_publishable_...`) from your
project's API settings into `config.js`. Never use the secret key here.

Commit and push. Create your own account first, with the username **Joey**, so the banner
says "Joey's Recipes". New accounts start empty, with a button that adds the two
example recipes from `recipes.js`.

## If a friend forgets their password
Accounts have no email, so you reset it. In the SQL Editor, run this with their
username in lowercase, then tell them the new password:

```sql
update auth.users
set encrypted_password = extensions.crypt('new-password-here', extensions.gen_salt('bf'))
where email = 'their-username@recipebook.invalid';
```
