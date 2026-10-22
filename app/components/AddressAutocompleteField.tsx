import { useEffect, useState } from 'react';
import { useFetcher } from 'react-router';

import { paths } from '../lib/paths';
import { MIN_QUERY_LENGTH } from '../lib/search-constants';
import type { AddressSuggestion } from '../routes/profile/profile.geocode';
import { FieldLabel, Input } from './Input';

const DEBOUNCE_MS = 500;

interface AddressAutocompleteFieldProps {
  label: string;
  hint?: string;
  cityFieldName: string;
  latFieldName: string;
  lonFieldName: string;
  defaultCity?: string;
  defaultLat?: number | null;
  defaultLon?: number | null;
}

interface GeocodeFetcherData {
  suggestions: AddressSuggestion[];
}

export function AddressAutocompleteField({
  label,
  hint,
  cityFieldName,
  latFieldName,
  lonFieldName,
  defaultCity = '',
  defaultLat,
  defaultLon,
}: AddressAutocompleteFieldProps) {
  const [city, setCity] = useState(defaultCity);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | undefined>(
    defaultLat != null && defaultLon != null ? { lat: defaultLat, lon: defaultLon } : undefined,
  );
  const [showSuggestions, setShowSuggestions] = useState(false);
  const geocodeFetcher = useFetcher<GeocodeFetcherData>();
  // Suggestions the user typed below the search threshold on - hidden so they don't reappear once
  // the text is long enough again (a new load replaces them).
  const [dismissedData, setDismissedData] = useState<GeocodeFetcherData | undefined>(undefined);

  const trimmedCity = city.trim();

  useEffect(() => {
    if (trimmedCity.length < MIN_QUERY_LENGTH || trimmedCity === defaultCity) {
      return;
    }

    // A newer load aborts the one still in flight, so suggestions for text the user has already
    // typed past never land.
    const timeout = setTimeout(() => {
      geocodeFetcher.load(`${paths.profileGeocode()}?q=${encodeURIComponent(trimmedCity)}`);
    }, DEBOUNCE_MS);

    return () => clearTimeout(timeout);
    // fetcher identity changes every render by design; only re-run when the text changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trimmedCity, defaultCity]);

  const suggestions =
    geocodeFetcher.data && geocodeFetcher.data !== dismissedData ? geocodeFetcher.data.suggestions : [];

  function handleSelect(suggestion: AddressSuggestion) {
    setCity(suggestion.city);
    setCoords({ lat: suggestion.lat, lon: suggestion.lon });
    setShowSuggestions(false);
  }

  return (
    <div className="relative">
      <FieldLabel htmlFor="address-autocomplete">{label}</FieldLabel>
      <Input
        id="address-autocomplete"
        name={cityFieldName}
        type="text"
        value={city}
        onChange={(event) => {
          setCity(event.target.value);
          setCoords(undefined);
          setShowSuggestions(true);
          // Too short to search: drop the old suggestions so they don't reappear once it's long enough.
          if (event.target.value.trim().length < MIN_QUERY_LENGTH) {
            setDismissedData(geocodeFetcher.data);
          }
        }}
        onFocus={() => setShowSuggestions(true)}
        onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
        autoComplete="off"
        placeholder="Start typing your city or address..."
      />
      <input type="hidden" name={latFieldName} value={coords?.lat ?? ''} />
      <input type="hidden" name={lonFieldName} value={coords?.lon ?? ''} />

      {hint && <p className="mt-1 text-xs text-foreground-faint">{hint}</p>}

      {showSuggestions && trimmedCity.length >= MIN_QUERY_LENGTH && suggestions.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full divide-y divide-border-subtle overflow-hidden rounded-xl border border-border bg-surface shadow-lg">
          {suggestions.map((suggestion, index) => (
            <li key={`${suggestion.lat}-${suggestion.lon}-${index}`}>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handleSelect(suggestion)}
                className="w-full px-4 py-2.5 text-left text-sm transition-colors hover:bg-surface-subtle"
              >
                {suggestion.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
