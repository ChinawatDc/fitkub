-- Allow multiple weight logs per calendar day (history, not overwrite)
DROP INDEX IF EXISTS "weight_logs_user_date_uidx";
