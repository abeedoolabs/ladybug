/**
 * Radish's trackedFetch, for URLs that ARE the secret.
 *
 * trackedFetch (@datalayer/telemetry) reports each call with `endpoint` = the URL's path. For
 * a Slack or Discord webhook, or Telegram's /bot<token>/ API, the path is the credential, so
 * that would copy it into telemetry and the hub reporter. This reports the same metric
 * through the same adapter (getTelemetry().trackExternalCall, exactly as trackedFetch does),
 * with an endpoint label the caller chooses instead.
 *
 * Use trackedFetch itself wherever the secret travels in a header (the tracker providers).
 */
import { getTelemetry } from '@datalayer/telemetry';

export async function trackedFetchLabelled(
  service: string,
  endpoint: string,
  input: string | URL,
  init?: RequestInit
): Promise<Response> {
  const start = Date.now();
  let status = 0;
  let success = true;
  let error: string | undefined;
  try {
    const res = await fetch(input, init);
    status = res.status;
    success = res.ok;
    return res;
  } catch (err: any) {
    success = false;
    // Node's fetch errors do not carry the URL, but be certain: never the message's tail.
    error = err?.name === 'TimeoutError' ? 'timeout' : String(err?.cause?.code || err?.name || 'error');
    throw err;
  } finally {
    try {
      getTelemetry().trackExternalCall?.({
        service,
        endpoint,
        method: init?.method || 'GET',
        status,
        duration: Date.now() - start,
        success,
        error,
        timestamp: new Date()
      });
    } catch {
      // Telemetry failure must never break the call.
    }
  }
}
