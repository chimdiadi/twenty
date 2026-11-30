import { sanitizeAddressAutocompleteGeoapifyAddressDetails } from 'src/engine/core-modules/geo-map/drivers/geoapify/utils/sanitize-address-autocomplete-geoapify-address-details.util';

describe('sanitizeAddressAutocompleteGeoapifyAddressDetails', () => {
  it('returns an empty object when there are no properties', () => {
    expect(sanitizeAddressAutocompleteGeoapifyAddressDetails(undefined)).toEqual(
      {},
    );
  });

  it('maps a street address with an uppercase country code and location', () => {
    expect(
      sanitizeAddressAutocompleteGeoapifyAddressDetails({
        address_line1: '1600 Amphitheatre Parkway',
        housenumber: '1600',
        street: 'Amphitheatre Parkway',
        city: 'Mountain View',
        state: 'California',
        postcode: '94043',
        country_code: 'us',
        lat: 37.4224,
        lon: -122.0842,
      }),
    ).toEqual({
      street: '1600 Amphitheatre Parkway',
      city: 'Mountain View',
      state: 'California',
      postcode: '94043',
      country: 'US',
      location: { lat: 37.4224, lng: -122.0842 },
    });
  });

  it('keeps the local house number order from address_line1', () => {
    expect(
      sanitizeAddressAutocompleteGeoapifyAddressDetails({
        address_line1: 'Hauptstraße 5',
        housenumber: '5',
        street: 'Hauptstraße',
        country_code: 'de',
      }).street,
    ).toBe('Hauptstraße 5');
  });

  it('builds the street from its parts when address_line1 is a place name', () => {
    expect(
      sanitizeAddressAutocompleteGeoapifyAddressDetails({
        address_line1: 'Blue Bottle Coffee',
        housenumber: '66',
        street: 'Mint Street',
      }).street,
    ).toBe('66 Mint Street');
  });

  it('leaves street and location empty for a city result without coordinates', () => {
    expect(
      sanitizeAddressAutocompleteGeoapifyAddressDetails({
        address_line1: 'Berlin',
        city: 'Berlin',
        country_code: 'de',
      }),
    ).toEqual({
      street: undefined,
      city: 'Berlin',
      state: undefined,
      postcode: undefined,
      country: 'DE',
      location: undefined,
    });
  });
});
