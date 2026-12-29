# Medical Record Upload (Synthetic Testing)

The app sends the selected PDF/JPG/PNG to the `process-medical-record` Supabase Edge Function. The function holds the file in request memory, forwards it to Gemini, then discards it. It does not upload the source file to Supabase Storage. Supabase stores only extracted fields and the short demo result.

Use synthetic reports only. Do not upload real personnel, patient, or other personal health information to Gemini's free tier. The output is a software demonstration, not a diagnosis or reliable stress/mental-health prediction. It reports a screening result only when a named screening and score are explicitly present; general bloodwork is not used to infer mental health.

## One-time Supabase setup

1. In Supabase **SQL Editor**, create a new query, paste all of `supabase-medical-records-setup.sql`, and run it once.
2. Deploy `supabase/functions/process-medical-record/index.ts` as an Edge Function named `process-medical-record`.
3. In **Project Settings → Edge Functions → Secrets**, add `GEMINI_API_KEY` with the API key from Google AI Studio. The function defaults to `gemini-3.8-flash`; optionally set `GEMINI_MODEL` to another model available to your Gemini project.
4. Deploy or redeploy the function after adding the secret. Supabase supplies the function's own URL and publishable/anon key.
5. Open `app.html` while signed in as an account whose `public.approved_users.role` is `personnel`. Upload a synthetic report and choose **Medical History**. Each saved row is scoped to that user's Supabase Auth UID.

## Deploy from a terminal

From this project folder, with the Supabase CLI installed:

```powershell
supabase login
supabase link --project-ref kyrpdhxpuxnkuaableea
supabase secrets set GEMINI_API_KEY=your_key_here GEMINI_MODEL=gemini-3.8-flash
supabase functions deploy process-medical-record --project-ref kyrpdhxpuxnkuaableea
```

Replace the placeholder with your key. Do not commit the key or put it in `js/supabase-client.js`, HTML, or browser code. The Dashboard Secrets screen is preferable if you do not want the key in terminal history.

## Stored fields and limits

The table stores the owner UID, selected report type, entered test date, extracted JSON, short Gemini result, processing status, model ID, and creation time. It does not store the source document, filename, or file bytes. Free-tier model access and quotas can change. If Gemini has no quota/model access or Supabase setup is incomplete, the UI shows an error and no medical-record row is created.
