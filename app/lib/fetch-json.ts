// Thrown when the request never got an answer (offline, DNS, CORS, connection reset). Kept apart
// from other errors so callers can tell "no connection" from a bug in their own code.
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('Network request failed.', { cause });
    this.name = 'NetworkError';
  }
}

// Fetches `url` and parses JSON, aborting with `signal`. Throws a plain Error with the server's
// message on a non-2xx answer, and a NetworkError when there was no answer at all. An abort is
// rethrown untouched.
export async function fetchJson<R>(url: string, signal: AbortSignal): Promise<R> {
  let response: Response;

  try {
    response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  } catch (error) {
    throw error instanceof TypeError ? new NetworkError(error) : error;
  }

  if (!response.ok) {
    let message = `Request failed (${response.status}).`;

    try {
      const body = (await response.json()) as { error?: string };

      if (body.error) {
        message = body.error;
      }
    } catch {
      // keep the generic message
    }

    throw new Error(message);
  }

  return (await response.json()) as R;
}
