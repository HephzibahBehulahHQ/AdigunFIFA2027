/**
 * @param {string} action
 * @param {Record<string, string>} [params]
 * @param {AbortSignal} [signal]
 */
export async function footballData(action, params = {}, signal = undefined) {
  signal?.throwIfAborted();
  const query = new URLSearchParams({ action, ...params });
  const response = await fetch("/api/football?" + query, { signal });
  let result;
  try {
    result = await response.json();
  } catch (error) {
    // Cancellation may happen after headers arrive, while the body is read.
    signal?.throwIfAborted();
    if (error?.name === "AbortError") throw error;
    if (response.status === 404)
      throw Error(
        "The football data service is not connected to this deployment.",
      );
    throw Error(
      `The football data service returned an unreadable response (HTTP ${response.status}). Retry.`,
    );
  }
  signal?.throwIfAborted();
  if (
    !response.ok ||
    !result?.source ||
    !result?.retrievedAt ||
    !("data" in result)
  )
    throw Error(result?.error || "Football data unavailable");
  return result;
}
