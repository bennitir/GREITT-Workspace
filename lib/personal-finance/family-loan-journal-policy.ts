/** Family loan journal: explicitly isolated local test runtimes only. */
export const LOCAL_FAMILY_DATABASE = 'gloggt_v03_reconciliation_test_20261031';

export function familyLoanJournalLocalEnabled(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  if (
      env.VERCEL || env.VERCEL_ENV ||
      env.NODE_ENV === 'production') return false;

  if (!env.DATABASE_URL) return false;

  try {
    const url = new URL(env.DATABASE_URL);

    if (!['postgresql:', 'postgres:'].includes(url.protocol) ||
        !['127.0.0.1', 'localhost'].includes(url.hostname.toLowerCase()) ||
        !url.password || url.hash ||
        ['host', 'hostaddr', 'service', 'options'].some(
          key => url.searchParams.has(key)
        )) return false;

    const username = decodeURIComponent(url.username);

    const legacy =
      env.GLOGGT_FAMILY_LOAN_LOCAL_JOURNAL === 'V03_LOCAL_ONLY' &&
      url.port === '55432' &&
      url.pathname === `/${LOCAL_FAMILY_DATABASE}` &&
      username === 'v03_reconciliation_runtime_20261031';

    const a02 =
      url.port === '55434' &&
      url.pathname === '/gloggt_local_own_transfer_20261123' &&
      username === 'gloggt_local_own_transfer_app_20261123' &&
      env.GLOGGT_OWN_TRANSFER_LOCAL_FIXTURE ===
        'reviewed-isolated-fixture-20261123' &&
      !env.NEXT_PUBLIC_SUPABASE_URL &&
      !env.SUPABASE_URL;

    return legacy || a02;
  } catch {
    return false;
  }
}
