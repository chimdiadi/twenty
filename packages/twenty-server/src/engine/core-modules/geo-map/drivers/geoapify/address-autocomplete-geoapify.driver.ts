import { type AxiosInstance } from 'axios';
import { isNonEmptyString } from '@sniptt/guards';

import { parseAddressAutocompleteGeoapifyPlaceReference } from 'src/engine/core-modules/geo-map/drivers/geoapify/utils/parse-address-autocomplete-geoapify-place-reference.util';
import { sanitizeAddressAutocompleteGeoapifySuggestions } from 'src/engine/core-modules/geo-map/drivers/geoapify/utils/sanitize-address-autocomplete-geoapify-suggestions.util';
import {
  type AddressAutocompleteDetailsInput,
  type AddressAutocompleteDriver,
  type AddressAutocompleteSuggestionsInput,
} from 'src/engine/core-modules/geo-map/drivers/types/address-autocomplete-driver.type';
import { type GeoMapAddressFields } from 'src/engine/core-modules/geo-map/types/geo-map-address-fields.type';
import { type GeoMapAutocompleteSanitizedResult } from 'src/engine/core-modules/geo-map/types/geo-map-autocomplete-sanitized-result.type';

const ADDRESS_AUTOCOMPLETE_GEOAPIFY_URL =
  'https://api.geoapify.com/v1/geocode/autocomplete';
const RESULTS_LIMIT = 5;

export class AddressAutocompleteGeoapifyDriver implements AddressAutocompleteDriver {
  constructor(
    private readonly apiKey: string,
    private readonly httpClient: AxiosInstance,
  ) {}

  async getSuggestions({
    query,
    country,
    isCityOnly,
  }: AddressAutocompleteSuggestionsInput): Promise<
    GeoMapAutocompleteSanitizedResult[]
  > {
    const trimmedQuery = query.trim();

    if (!isNonEmptyString(trimmedQuery)) {
      return [];
    }

    const searchParams = new URLSearchParams({
      text: trimmedQuery,
      format: 'json',
      limit: String(RESULTS_LIMIT),
      apiKey: this.apiKey,
    });

    if (isNonEmptyString(country)) {
      searchParams.set('filter', `countrycode:${country.toLowerCase()}`);
    }

    if (isCityOnly) {
      searchParams.set('type', 'city');
    }

    const result = await this.httpClient.get(
      `${ADDRESS_AUTOCOMPLETE_GEOAPIFY_URL}?${searchParams.toString()}`,
    );

    return sanitizeAddressAutocompleteGeoapifySuggestions(result.data?.results);
  }

  async getAddressDetails({
    placeId,
  }: AddressAutocompleteDetailsInput): Promise<GeoMapAddressFields> {
    return parseAddressAutocompleteGeoapifyPlaceReference(placeId);
  }
}
