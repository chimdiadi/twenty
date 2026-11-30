import { type AxiosInstance } from 'axios';

import { AddressAutocompleteGeoapifyDriver } from 'src/engine/core-modules/geo-map/drivers/geoapify/address-autocomplete-geoapify.driver';

const buildDriver = (responseData: unknown) => {
  const get = jest.fn().mockResolvedValue({ data: responseData });
  const driver = new AddressAutocompleteGeoapifyDriver('test-key', {
    get,
  } as unknown as AxiosInstance);

  const getRequestedUrl = () => new URL(get.mock.calls[0][0]);

  return { driver, get, getRequestedUrl };
};

const GARDEN_GROVE_RESULT = {
  formatted:
    '10 Downing Street, Garden Grove, CA 92840, United States of America',
  address_line1: '10 Downing Street',
  housenumber: '10',
  street: 'Downing Street',
  city: 'Garden Grove',
  state: 'California',
  postcode: '92840',
  country_code: 'us',
  lat: 33.7854385,
  lon: -117.9174816,
};

describe('AddressAutocompleteGeoapifyDriver', () => {
  it('queries autocomplete with the country filter and city type', async () => {
    const { driver, getRequestedUrl } = buildDriver({ results: [] });

    await driver.getSuggestions({
      query: '  Berl ',
      country: 'DE',
      isCityOnly: true,
    });

    const url = getRequestedUrl();

    expect(url.origin + url.pathname).toBe(
      'https://api.geoapify.com/v1/geocode/autocomplete',
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      text: 'Berl',
      format: 'json',
      limit: '5',
      apiKey: 'test-key',
      filter: 'countrycode:de',
      type: 'city',
    });
  });

  it('does not call the API for a blank query', async () => {
    const { driver, get } = buildDriver({ results: [] });

    expect(await driver.getSuggestions({ query: '   ' })).toEqual([]);
    expect(get).not.toHaveBeenCalled();
  });

  it('returns the selected suggestion address without a second request', async () => {
    const { driver, get } = buildDriver({ results: [GARDEN_GROVE_RESULT] });

    const [suggestion] = await driver.getSuggestions({ query: '10 Downing' });
    const address = await driver.getAddressDetails({
      placeId: suggestion.placeId,
    });

    expect(suggestion.text).toBe(GARDEN_GROVE_RESULT.formatted);
    expect(get).toHaveBeenCalledTimes(1);
    expect(address).toEqual({
      street: '10 Downing Street',
      city: 'Garden Grove',
      state: 'California',
      postcode: '92840',
      country: 'US',
      location: { lat: 33.7854385, lng: -117.9174816 },
    });
  });
});
