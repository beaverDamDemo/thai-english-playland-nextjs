-- Optional email per player and one-time password reset links. Safe to reapply.
-- Several players may share one email (a family, or one person with two accounts).
ALTER TABLE public.thai_english_playland_users
    ADD COLUMN IF NOT EXISTS email VARCHAR(254);

CREATE INDEX IF NOT EXISTS idx_thai_english_playland_users_email
    ON public.thai_english_playland_users (email) WHERE email IS NOT NULL;

-- Only a hash of the secret in the link is stored. A used link is deleted.
CREATE TABLE IF NOT EXISTS public.thai_english_playland_password_resets (
    token_hash CHAR(64) PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.thai_english_playland_users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_thai_english_playland_password_resets_user
    ON public.thai_english_playland_password_resets (user_id);

-- Requests for a link, to limit how many emails are sent. Hashes only; kept for a day.
CREATE TABLE IF NOT EXISTS public.thai_english_playland_reset_requests (
    id BIGSERIAL PRIMARY KEY,
    email_hash CHAR(64) NOT NULL,
    ip_hash CHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_thai_english_playland_reset_requests_created
    ON public.thai_english_playland_reset_requests (created_at);

INSERT INTO public.thai_english_playland_schema_changes (name)
VALUES ('008_password_reset')
ON CONFLICT (name) DO NOTHING;
