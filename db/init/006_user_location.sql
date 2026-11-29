-- Rough location per player: ISO country code from the hosting platform's IP lookup.
-- No IP address or city is stored. Safe to reapply.
ALTER TABLE public.thai_english_playland_users
    ADD COLUMN IF NOT EXISTS country CHAR(2),
    ADD COLUMN IF NOT EXISTS location_updated_at TIMESTAMPTZ;

INSERT INTO public.thai_english_playland_schema_changes (name)
VALUES ('006_user_location')
ON CONFLICT (name) DO NOTHING;
