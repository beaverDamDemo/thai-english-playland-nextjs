-- Failed sign-in tries, so the login can slow down password guessing.
-- Stores the username tried and a hash of the IP address (never the IP itself).
-- Rows older than a day are deleted by the app. Safe to reapply.
CREATE TABLE IF NOT EXISTS public.thai_english_playland_login_attempts (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(255) NOT NULL,
    ip_hash CHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_thai_english_playland_login_attempts_username
    ON public.thai_english_playland_login_attempts (lower(username), created_at);
CREATE INDEX IF NOT EXISTS idx_thai_english_playland_login_attempts_ip
    ON public.thai_english_playland_login_attempts (ip_hash, created_at);

INSERT INTO public.thai_english_playland_schema_changes (name)
VALUES ('007_login_attempts')
ON CONFLICT (name) DO NOTHING;
