/** Temporary A01 acceptance boundary: no Production writes, including localhost
 * pointed at Production. No new paid service or env flag. Remove only after the
 * cross-workflow and integration acceptance checks are complete. */
export function householdExpenseTestStorageEnabled(env: Readonly<Record<string, string | undefined>> = process.env): boolean {
  if (env.VERCEL_ENV === 'production') return false;
  try {
    const url = new URL(env.DATABASE_URL ?? '');
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.username || !url.password || url.hash ||
        ['host', 'hostaddr', 'service', 'options'].some(k => url.searchParams.has(k))) return false;
    const username = decodeURIComponent(url.username);
    const database = decodeURIComponent(url.pathname.slice(1));
    const ref = 'rfvuzcchsaamrykpdiqm';
    if (database === 'postgres' && url.searchParams.getAll('sslmode').length === 1 &&
        url.searchParams.get('sslmode') === 'verify-full') {
      const direct = url.hostname === `db.${ref}.supabase.co` && ['postgres', 'gloggt_preview_runtime'].includes(username) && ['', '5432'].includes(url.port);
      const pool = url.hostname === 'aws-0-eu-west-1.pooler.supabase.com' && [`postgres.${ref}`, `gloggt_preview_runtime.${ref}`].includes(username) && ['5432', '6543'].includes(url.port);
      if (!direct && !pool) return false;
      return ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL'].every(key => !env[key] || env[key]?.replace(/\/$/, '') === `https://${ref}.supabase.co`);
    }
    return !env.VERCEL && !env.VERCEL_ENV && ['localhost', '127.0.0.1'].includes(url.hostname) && (
      (url.port === '55432' &&
       database === 'gloggt_v03_reconciliation_test_20261031' &&
       username === 'v03_reconciliation_runtime_20261031') ||
      (url.port === '55434' &&
       database === 'gloggt_local_own_transfer_20261123' &&
       username === 'gloggt_local_own_transfer_app_20261123')
    ) &&
      !env.NEXT_PUBLIC_SUPABASE_URL && !env.SUPABASE_URL && !env.SUPABASE_SERVICE_ROLE_KEY;
  } catch { return false; }
}
