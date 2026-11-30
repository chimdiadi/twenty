import { isNonEmptyString } from '@sniptt/guards';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type AddressAutocompleteGeoapifyPlaceProperties } from 'src/engine/core-modules/geo-map/drivers/geoapify/types/address-autocomplete-geoapify-place-properties.type';
import { sanitizeAddressAutocompleteGeoapifyAddressDetails } from 'src/engine/core-modules/geo-map/drivers/geoapify/utils/sanitize-address-autocomplete-geoapify-address-details.util';
import { serializeAddressAutocompleteGeoapifyPlaceReference } from 'src/engine/core-modules/geo-map/drivers/geoapify/utils/serialize-address-autocomplete-geoapify-place-reference.util';
import { type GeoMapAutocompleteSanitizedResult } from 'src/engine/core-modules/geo-map/types/geo-map-autocomplete-sanitized-result.type';

// Geoapify's place-details endpoint misses many autocomplete results, so the
// address travels inside the placeId and needs no second lookup.
export const sanitizeAddressAutocompleteGeoapifySuggestions = (
  results: AddressAutocompleteGeoapifyPlaceProperties[] | undefined,
): GeoMapAutocompleteSanitizedResult[] => {
  if (!isNonEmptyArray(results)) {
    return [];
  }

  return results.flatMap((result) =>
    isNonEmptyString(result.formatted)
      ? [
          {
            text: result.formatted,
            placeId: serializeAddressAutocompleteGeoapifyPlaceReference(
              sanitizeAddressAutocompleteGeoapifyAddressDetails(result),
            ),
          },
        ]
      : [],
  );
};
