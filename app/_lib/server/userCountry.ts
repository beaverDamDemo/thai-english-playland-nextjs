import { db } from './db';

/**
 * Country code Vercel adds from the visitor's IP address (e.g. "TH"), or null when
 * running locally, behind some proxies, or when the value doesn't look like a code.
 * The IP address itself is never stored.
 */
export function getRequestCountry(request: Request): string | null {
  const country = request.headers.get('x-vercel-ip-country')?.trim().toUpperCase();
  return country && /^[A-Z]{2}$/.test(country) ? country : null;
}

/**
 * Saves the player's rough location (country only). Writes at most once a day per
 * user unless the country changed. Never throws: a missing column (migration 006 not
 * applied yet) or any other error must not break login or page loads.
 */
export async function recordUserCountry(userId: number, request: Request): Promise<void> {
  const country = getRequestCountry(request);
  if (!country) return;
  try {
    await db`
      UPDATE public.thai_english_playland_users
      SET country = ${country}, location_updated_at = NOW()
      WHERE id = ${userId}
        AND (
          country IS DISTINCT FROM ${country}
          OR location_updated_at IS NULL
          OR location_updated_at < NOW() - INTERVAL '1 day'
        );
    `;
  } catch (error) {
    console.warn('recordUserCountry: could not save country:', error);
  }
}

/** user id → country code for every player with a known country; empty if the column is missing. */
export async function getUserCountries(): Promise<Map<number, string>> {
  try {
    const rows = await db<Array<{ id: number; country: string }>>`
      SELECT id, country
      FROM public.thai_english_playland_users
      WHERE country IS NOT NULL;
    `;
    return new Map(rows.map((row) => [row.id, row.country.trim()]));
  } catch (error) {
    console.warn('getUserCountries: could not read countries:', error);
    return new Map();
  }
}
