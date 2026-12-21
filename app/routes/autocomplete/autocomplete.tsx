import { useCallback, useState } from 'react';

import type { Route } from './+types/autocomplete';
import { Autocomplete } from '../../components/Autocomplete';
import { OptionContent } from '../../components/AutocompleteOption';
import { AutocompleteSearchParam, RequestOutcome } from '../../enums/autocomplete-demo.enum';
import { Card } from '../../components/Card';
import { PageHeader } from '../../components/PageHeader';
import { fetchJson } from '../../lib/fetch-json';
import { assertDemoEnabled } from '../../lib/demo.server';
import { paths } from '../../lib/paths';

const MAX_LOG_ENTRIES = 12;

interface DemoItem {
  id: string;
  title: string;
  subtitle: string;
  hue: number;
}

interface LogEntry {
  id: number;
  query: string;
  outcome: RequestOutcome;
}

export function meta(_args: Route.MetaArgs) {
  return [{ title: 'Autocomplete demo' }];
}

function Avatar({ item }: { item: DemoItem }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
      style={{ backgroundColor: `hsl(${item.hue} 55% 42%)` }}
    >
      {item.title.slice(0, 2).toUpperCase()}
    </span>
  );
}

export function loader() {
  assertDemoEnabled();

  return null;
}

export default function AutocompleteDemo() {
  const [offline, setOffline] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [selected, setSelected] = useState<DemoItem | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);

  // One adapter for all three demos: the component only needs "query + signal -> items".
  const fetchItems = useCallback(
    async (query: string, signal: AbortSignal) => {
      const id = Date.now() + Math.random();
      const update = (outcome: LogEntry['outcome']) =>
        setLog((entries) => entries.map((entry) => (entry.id === id ? { ...entry, outcome } : entry)));

      setLog((entries) => [{ id, query, outcome: RequestOutcome.Pending }, ...entries].slice(0, MAX_LOG_ENTRIES));

      try {
        if (offline) {
          // What fetch() does with no connection.
          throw new TypeError('Failed to fetch');
        }

        const params = new URLSearchParams({ [AutocompleteSearchParam.Query]: query });

        if (failNext) {
          params.set(AutocompleteSearchParam.Fail, '1');
        }

        const data = await fetchJson<{ items: DemoItem[] }>(`${paths.autocompleteSearch()}?${params}`, signal);
        update(RequestOutcome.Delivered);

        return data.items;
      } catch (error) {
        update(signal.aborted ? RequestOutcome.Cancelled : RequestOutcome.Failed);
        throw error;
      }
    },
    [offline, failNext],
  );

  function handleOnlineToggle(next: boolean) {
    setOffline(next);

    if (!next) {
      // Same signal the browser sends when connectivity returns.
      window.dispatchEvent(new Event('online'));
    }
  }

  return (
    <div className="page-container space-y-section">
      <PageHeader
        title="Autocomplete"
        description="Reusable async combobox: debounce, abort + stale-response guard, LRU cache, keyboard and screen reader support, virtualized list."
      />

      <Card className="p-card">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-foreground-body">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={offline} onChange={(event) => handleOnlineToggle(event.target.checked)} />
            Simulate offline
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={failNext} onChange={(event) => setFailNext(event.target.checked)} />
            Server returns an error
          </label>
        </div>
        <p className="mt-3 text-sm text-foreground-subtle">
          The mock server answers short queries <strong>slower</strong> than long ones. Type &quot;fac&quot;, pause,
          then &quot;ebook&quot; - the reply for &quot;fac&quot; arrives last and is ignored. Backspace to a query you
          already searched: it comes from the cache with no request (see the log).
        </p>
      </Card>

      <div className="grid gap-section lg:grid-cols-2">
        <Card className="space-y-6 p-card">
          <div className="space-y-2">
            <h2 className="text-title text-foreground">Text only</h2>
            <Autocomplete<DemoItem>
              label="Search by name"
              placeholder="Try: fac, foo, for..."
              minLength={2}
              fetchResults={fetchItems}
              getKey={(item) => item.id}
              getLabel={(item) => item.title}
              onSelect={setSelected}
              renderOption={(item, { query }) => <OptionContent title={item.title} query={query} />}
            />
          </div>

          <div className="space-y-2">
            <h2 className="text-title text-foreground">Avatar + subtitle</h2>
            <Autocomplete<DemoItem>
              label="Search with details"
              placeholder="Try: foo, fig, rea..."
              minLength={2}
              fetchResults={fetchItems}
              getKey={(item) => item.id}
              getLabel={(item) => item.title}
              onSelect={setSelected}
              renderOption={(item, { query }) => (
                <OptionContent
                  title={item.title}
                  subtitle={item.subtitle}
                  leading={<Avatar item={item} />}
                  query={query}
                />
              )}
            />
          </div>

          <div className="space-y-2">
            <h2 className="text-title text-foreground">500 results (virtualized)</h2>
            <Autocomplete<DemoItem>
              label="Search cats"
              placeholder="Type: cat"
              minLength={2}
              fetchResults={fetchItems}
              getKey={(item) => item.id}
              getLabel={(item) => item.title}
              onSelect={setSelected}
              renderOption={(item) => <OptionContent title={item.title} subtitle={item.subtitle} />}
            />
          </div>

          <p className="text-sm text-foreground-subtle" aria-live="polite">
            Selected: <strong>{selected ? selected.title : 'nothing yet'}</strong>
          </p>
        </Card>

        <Card className="p-card">
          <h2 className="text-title text-foreground">Request log</h2>
          <ul className="mt-3 space-y-1 font-mono text-xs text-foreground-body">
            {log.length === 0 && <li className="text-foreground-faint">No requests yet.</li>}
            {log.map((entry) => (
              <li key={entry.id} className="flex justify-between gap-3">
                <span>GET q=&quot;{entry.query}&quot;</span>
                <span
                  className={
                    entry.outcome === RequestOutcome.Delivered
                      ? 'text-success'
                      : entry.outcome === RequestOutcome.Pending
                        ? 'text-foreground-faint'
                        : 'text-danger'
                  }
                >
                  {entry.outcome}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
