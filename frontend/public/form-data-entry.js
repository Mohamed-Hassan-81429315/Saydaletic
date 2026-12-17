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
  const nationalPrefix = typeof country[5] === "string" ? country[5] : "";

  return {
    callingCode: country[0],
    maxNationalLength: maxPossibleLength + nationalPrefix.length,
  };
}

function parsePhone(value, countryCode) {
  const normalized = normalizePhone(value);
  if (!/^\+?[0-9][0-9().\s-]*$/.test(normalized)) return null;
  const phone = parsePhoneNumberFromString(normalized, countryCode);
  if (!phone) return null;
  return {
    number: phone.number,
    possible: phone.isPossible(),
    valid: phone.isValid(),
  };
}

function normalizePhone(value) {
  return value
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)));
}

window.HabbatyFormData = {
  countries: allCountries.map(([name, code]) => ({ code, name })),
  regions: Object.fromEntries(
    allCountries.map(([, code, regions]) => [
      code,
      regions.map(([name, regionCode]) => ({ name, state_code: regionCode })),
    ])
  ),
  getPhoneInfo,
  normalizePhone,
  parsePhone,
};
