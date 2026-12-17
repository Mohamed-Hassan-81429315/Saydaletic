import { allCountries } from "country-region-data";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import metadata from "libphonenumber-js/metadata.max.json";

function getPhoneInfo(countryCode) {
  const country = metadata.countries[countryCode];
  if (!country) return { callingCode: "", maxNationalLength: 15 };

  const possibleLengths = Array.isArray(country[3])
    ? country[3]
    : country[3]?.national || [];
  const maxPossibleLength = possibleLengths.length ? Math.max(...possibleLengths) : 15;
  const nationalPrefix = typeof country[4] === "string" ? country[4] : "";

  return {
    callingCode: country[0],
    maxNationalLength: maxPossibleLength + nationalPrefix.length,
  };
}

function parsePhone(value, countryCode) {
  const phone = parsePhoneNumberFromString(value, countryCode);
  if (!phone) return null;
  return { number: phone.number, possible: phone.isPossible() };
}

window.HabbatyFormData = {
  countries: allCountries.map(({ countryName, countryShortCode, regions }) => ({
    code: countryShortCode,
    name: countryName,
    regions,
  })),
  getPhoneInfo,
  parsePhone,
};
