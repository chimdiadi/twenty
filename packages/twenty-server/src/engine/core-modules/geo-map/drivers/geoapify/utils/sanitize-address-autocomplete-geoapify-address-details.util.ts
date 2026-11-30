import { isNonEmptyString, isNumber } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type AddressAutocompleteGeoapifyPlaceProperties } from 'src/engine/core-modules/geo-map/drivers/geoapify/types/address-autocomplete-geoapify-place-properties.type';
import { type GeoMapAddressFields } from 'src/engine/core-modules/geo-map/types/geo-map-address-fields.type';

// address_line1 already orders the house number the local way ("Hauptstraße 5"
// vs "5 Main Street"), but for amenities it holds the place name instead.
const getStreet = ({
  address_line1,
  housenumber,
  street,
}: AddressAutocompleteGeoapifyPlaceProperties): string | undefined => {
  if (!isNonEmptyString(street)) {
    return undefined;
  }

  if (!isNonEmptyString(housenumber)) {
    return street;
  }

  const isAddressLineTheStreetAddress =
    isNonEmptyString(address_line1) &&
    address_line1.includes(street) &&
    address_line1.includes(housenumber);

  return isAddressLineTheStreetAddress
    ? address_line1
    : `${housenumber} ${street}`;
};

export const sanitizeAddressAutocompleteGeoapifyAddressDetails = (
  properties: AddressAutocompleteGeoapifyPlaceProperties | undefined,
): GeoMapAddressFields => {
  if (!isDefined(properties)) {
    return {};
  }

  const { city, state, postcode, country_code, lat, lon } = properties;

  return {
    street: getStreet(properties),
    city,
    state,
    postcode,
    country: isNonEmptyString(country_code)
      ? country_code.toUpperCase()
      : undefined,
    location: isNumber(lat) && isNumber(lon) ? { lat, lng: lon } : undefined,
  };
};
