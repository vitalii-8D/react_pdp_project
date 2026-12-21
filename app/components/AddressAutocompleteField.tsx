import { useState } from 'react';

import { fetchJson } from '../lib/fetch-json';
import { paths } from '../lib/paths';
import { MIN_QUERY_LENGTH } from '../lib/search-constants';
import type { AddressSuggestion } from '../routes/profile/profile.geocode';
import { Autocomplete } from './Autocomplete';
import { OptionContent } from './AutocompleteOption';
import { FieldLabel } from './Input';

// Nominatim allows ~1 request/sec, so wait for a longer pause than the generic default.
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

async function fetchSuggestions(query: string, signal: AbortSignal) {
  const data = await fetchJson<{ suggestions: AddressSuggestion[] }>(
    `${paths.profileGeocode()}?q=${encodeURIComponent(query)}`,
    signal,
  );

  return data.suggestions;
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
  const [coords, setCoords] = useState<{ lat: number; lon: number } | undefined>(
    defaultLat != null && defaultLon != null ? { lat: defaultLat, lon: defaultLon } : undefined,
  );

  return (
    <div>
      <FieldLabel htmlFor="address-autocomplete">{label}</FieldLabel>
      <Autocomplete<AddressSuggestion>
        id="address-autocomplete"
        label={label}
        name={cityFieldName}
        defaultValue={defaultCity}
        placeholder="Start typing your city or address..."
        debounceMs={DEBOUNCE_MS}
        minLength={MIN_QUERY_LENGTH}
        fetchResults={fetchSuggestions}
        getKey={(suggestion) => `${suggestion.lat}:${suggestion.lon}:${suggestion.label}`}
        getLabel={(suggestion) => suggestion.city}
        // Typing invalidates a coordinate chosen earlier; picking a suggestion sets it again.
        onInputChange={() => setCoords(undefined)}
        onSelect={(suggestion) => setCoords({ lat: suggestion.lat, lon: suggestion.lon })}
        renderOption={(suggestion) => <OptionContent title={suggestion.label} />}
      />
      <input type="hidden" name={latFieldName} value={coords?.lat ?? ''} />
      <input type="hidden" name={lonFieldName} value={coords?.lon ?? ''} />

      {hint && <p className="mt-1 text-xs text-foreground-faint">{hint}</p>}
    </div>
  );
}
