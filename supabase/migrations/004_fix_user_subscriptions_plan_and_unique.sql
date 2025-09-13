-- Fix missing 'plan' column and ensure unique subscription per user

-- Add 'plan' column if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'user_subscriptions'
      AND column_name = 'plan'
  ) THEN
    ALTER TABLE public.user_subscriptions
    ADD COLUMN plan text DEFAULT 'pro';
  END IF;
END $$;

-- Ensure unique index on user_id for upsert
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'user_subscriptions_user_id_unique'
  ) THEN
    CREATE UNIQUE INDEX user_subscriptions_user_id_unique
      ON public.user_subscriptions (user_id);
  END IF;
END $$;

-- Optional: backfill plan from price id if available
UPDATE public.user_subscriptions
SET plan = CASE
  WHEN plan IS NULL OR plan = '' THEN
    CASE
      WHEN stripe_price_id ILIKE '%plus%' THEN 'plus'
      WHEN stripe_price_id ILIKE '%pro%' THEN 'pro'
      ELSE 'pro'
    END
  ELSE plan
END;
