-- Optional: run the "notify-followed" function every 6 hours (Supabase Dashboard > SQL editor).
-- 1) Enable the pg_cron and pg_net extensions (Database > Extensions).
-- 2) Replace the three placeholders, then run this once.
select cron.schedule(
  'notify-followed',
  '0 */6 * * *',
  $$
  select net.http_post(
    url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/notify-followed',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'YOUR_CRON_SECRET'),
    body := '{}'::jsonb
  );
  $$
);
