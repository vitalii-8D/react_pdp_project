import type { Route } from './+types/autocomplete.search';
import { AutocompleteSearchParam } from '../../enums/autocomplete-demo.enum';
import { assertDemoEnabled } from '../../lib/demo.server';
import { searchDemoItems } from '../../lib/autocomplete/demo-data.server';

const HTTP_INTERNAL_SERVER_ERROR = 500;
const MAX_DELAY_MS = 5000;
const MIN_DELAY_MS = 150;
const BASE_DELAY_MS = 1500;
const DELAY_PER_CHAR_MS = 250;

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const timeout = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timeout);
        resolve();
      },
      { once: true },
    );
  });
}

// Mock backend for the autocomplete demo. Latency is deliberately inverse to the query length
// (short queries are slow), so typing "fac" then "ebook" makes the answer for "fac" arrive AFTER
// the one for "facebook" - the out-of-order case the component has to survive.
// `?delay=<ms>` overrides it, `?fail=1` simulates a server error.
export async function loader({ request }: Route.LoaderArgs) {
  assertDemoEnabled();

  const url = new URL(request.url);
  const query = url.searchParams.get(AutocompleteSearchParam.Query) ?? '';
  const delayParam = Number(url.searchParams.get(AutocompleteSearchParam.Delay));
  const delay =
    Number.isFinite(delayParam) && url.searchParams.has(AutocompleteSearchParam.Delay)
      ? delayParam
      : Math.max(MIN_DELAY_MS, BASE_DELAY_MS - query.length * DELAY_PER_CHAR_MS);

  await wait(Math.min(delay, MAX_DELAY_MS), request.signal);

  if (url.searchParams.get(AutocompleteSearchParam.Fail)) {
    return Response.json({ error: 'The demo server failed on purpose.' }, { status: HTTP_INTERNAL_SERVER_ERROR });
  }

  return Response.json({ query, items: searchDemoItems(query) });
}
