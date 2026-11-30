import { parseAddressAutocompleteGeoapifyPlaceReference } from 'src/engine/core-modules/geo-map/drivers/geoapify/utils/parse-address-autocomplete-geoapify-place-reference.util';
import { sanitizeAddressAutocompleteGeoapifySuggestions } from 'src/engine/core-modules/geo-map/drivers/geoapify/utils/sanitize-address-autocomplete-geoapify-suggestions.util';

describe('sanitizeAddressAutocompleteGeoapifySuggestions', () => {
  it('returns an empty array for missing or empty results', () => {
    expect(sanitizeAddressAutocompleteGeoapifySuggestions(undefined)).toEqual(
      [],
    );
    expect(sanitizeAddressAutocompleteGeoapifySuggestions([])).toEqual([]);
  });

  it('shows the formatted address and carries the address in the place id', () => {
    const [suggestion] = sanitizeAddressAutocompleteGeoapifySuggestions([
      {
        formatted: 'Hauptstraße 5, 13158 Berlin, Germany',
        address_line1: 'Hauptstraße 5',
        housenumber: '5',
        street: 'Hauptstraße',
        city: 'Berlin',
        postcode: '13158',
        country_code: 'de',
        lat: 52.58,
        lon: 13.38,
      },
    ]);

    expect(suggestion.text).toBe('Hauptstraße 5, 13158 Berlin, Germany');
    expect(
      parseAddressAutocompleteGeoapifyPlaceReference(suggestion.placeId),
    ).toEqual({
      street: 'Hauptstraße 5',
      city: 'Berlin',
      state: undefined,
      postcode: '13158',
      country: 'DE',
      location: { lat: 52.58, lng: 13.38 },
    });
  });

  it('skips results without a formatted address', () => {
    expect(
      sanitizeAddressAutocompleteGeoapifySuggestions([
        { city: 'Nameless' },
        { formatted: 'Paris, France', city: 'Paris' },
      ]).map(({ text }) => text),
    ).toEqual(['Paris, France']);
  });
});
