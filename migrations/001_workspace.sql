-- One private workspace per deployment. Apply before enabling private mode.
CREATE TABLE IF NOT EXISTS eq_accounts (id text PRIMARY KEY,payload jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS eq_events (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,account_id text REFERENCES eq_accounts(id),event_type text NOT NULL,detail jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS eq_login_attempts (attempt_key text PRIMARY KEY,attempts integer NOT NULL DEFAULT 1,expires_at timestamptz NOT NULL DEFAULT now()+interval '15 minutes');
CREATE INDEX IF NOT EXISTS eq_events_account_time ON eq_events(account_id,created_at DESC);
