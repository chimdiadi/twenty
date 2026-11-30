import { parseAddressAutocompleteGeoapifyPlaceReference } from 'src/engine/core-modules/geo-map/drivers/geoapify/utils/parse-address-autocomplete-geoapify-place-reference.util';

describe('parseAddressAutocompleteGeoapifyPlaceReference', () => {
  it('returns no fields for an empty or unrelated place id', () => {
    expect(parseAddressAutocompleteGeoapifyPlaceReference('')).toEqual({
      street: undefined,
      city: undefined,
      state: undefined,
      postcode: undefined,
      country: undefined,
      location: undefined,
    });
  });

  it('drops an invalid country code, oversized text and out of range coordinates', () => {
    const placeId = new URLSearchParams({
      street: 'x'.repeat(201),
      city: 'Lyon',
      country: 'france',
      lat: '95',
      lng: '4.8',
    }).toString();

    expect(parseAddressAutocompleteGeoapifyPlaceReference(placeId)).toEqual({
      street: undefined,
      city: 'Lyon',
      state: undefined,
      postcode: undefined,
      country: undefined,
      location: undefined,
    });
  });

  it('ignores a location when one coordinate is missing or not a number', () => {
    expect(
      parseAddressAutocompleteGeoapifyPlaceReference('lat=45.7').location,
    ).toBeUndefined();
    expect(
      parseAddressAutocompleteGeoapifyPlaceReference('lat=abc&lng=4.8')
        .location,
    ).toBeUndefined();
  });
});
