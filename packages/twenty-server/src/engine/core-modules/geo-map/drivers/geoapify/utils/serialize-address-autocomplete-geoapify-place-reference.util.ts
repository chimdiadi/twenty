import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type GeoMapAddressFields } from 'src/engine/core-modules/geo-map/types/geo-map-address-fields.type';

export const serializeAddressAutocompleteGeoapifyPlaceReference = ({
  street,
  city,
  state,
  postcode,
  country,
  location,
}: GeoMapAddressFields): string => {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries({
    street,
    city,
    state,
    postcode,
    country,
  })) {
    if (isNonEmptyString(value)) {
      searchParams.set(key, value);
    }
  }

  if (isDefined(location?.lat) && isDefined(location?.lng)) {
    searchParams.set('lat', String(location.lat));
    searchParams.set('lng', String(location.lng));
  }

  return searchParams.toString();
};
