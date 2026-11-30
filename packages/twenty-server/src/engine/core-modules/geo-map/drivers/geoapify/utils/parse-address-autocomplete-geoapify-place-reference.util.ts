import { isNonEmptyString } from '@sniptt/guards';

import { type GeoMapAddressFields } from 'src/engine/core-modules/geo-map/types/geo-map-address-fields.type';
import { type GeoMapLocationFields } from 'src/engine/core-modules/geo-map/types/geo-map-location-fields.type';

const MAXIMUM_FIELD_LENGTH = 200;
const COUNTRY_CODE_REGEX = /^[A-Z]{2}$/;

const getTextField = (
  searchParams: URLSearchParams,
  key: string,
): string | undefined => {
  const value = searchParams.get(key)?.trim();

  return isNonEmptyString(value) && value.length <= MAXIMUM_FIELD_LENGTH
    ? value
    : undefined;
};

const getLocation = (
  searchParams: URLSearchParams,
): GeoMapLocationFields | undefined => {
  const lat = Number(searchParams.get('lat'));
  const lng = Number(searchParams.get('lng'));

  const isValidLocation =
    searchParams.has('lat') &&
    searchParams.has('lng') &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;

  return isValidLocation ? { lat, lng } : undefined;
};

export const parseAddressAutocompleteGeoapifyPlaceReference = (
  placeId: string,
): GeoMapAddressFields => {
  const searchParams = new URLSearchParams(placeId);
  const country = getTextField(searchParams, 'country');

  return {
    street: getTextField(searchParams, 'street'),
    city: getTextField(searchParams, 'city'),
    state: getTextField(searchParams, 'state'),
    postcode: getTextField(searchParams, 'postcode'),
    country:
      country && COUNTRY_CODE_REGEX.test(country) ? country : undefined,
    location: getLocation(searchParams),
  };
};
