import {
  AsYouType,
  type CountryCode,
  getCountryCallingCode,
  getExampleNumber,
  isSupportedCountry,
  parsePhoneNumberFromString,
} from "libphonenumber-js/max";
import examples from "libphonenumber-js/mobile/examples";

export function phoneCountry(country: string) {
  return isSupportedCountry(country) ? (country as CountryCode) : undefined;
}

export function restaurantPhoneNumber(value: string, country: string) {
  const region = phoneCountry(country);
  const input = value.trim();
  if (!region || input.length > 40 || !/^\+?[\d\s().-]+$/.test(input)) return;
  const number = parsePhoneNumberFromString(input, { defaultCountry: region, extract: false });
  if (number?.isValid() && number.country === region && !/^(\d)\1+$/.test(number.nationalNumber))
    return number.number;
}

export function restaurantPhoneError(country: string) {
  if (!phoneCountry(country)) return "Choose a country or territory with a phone calling code.";
  const name = new Intl.DisplayNames(["en"], { type: "region" }).of(country);
  return `Enter a valid phone number for ${name ?? country}.`;
}

function firstPhoneExample(country: string) {
  const region = phoneCountry(country);
  return region && getExampleNumber(region, examples)?.nationalNumber;
}

export function phoneFieldLocale(country: string) {
  const region = phoneCountry(country);
  return {
    prefix: region ? `+${getCountryCallingCode(region)}` : "",
    placeholder: firstPhoneExample(country) ?? "5550123",
  };
}

export function nationalPhoneDigits(value: string) {
  if (value.trimStart().startsWith("+")) {
    const formatter = new AsYouType();
    formatter.input(value);
    const callingCode = formatter.getCallingCode();
    if (callingCode) return formatter.getChars().slice(callingCode.length + 1);
  }
  return value.replace(/\D/g, "");
}

export function editRestaurantPhone(value: string, country: string) {
  const digits = nationalPhoneDigits(value).slice(0, 40);
  // Keep explicitly pasted international numbers available for country validation.
  const input = value.trimStart().startsWith("+") ? value.slice(0, 40) : digits;
  return restaurantPhoneNumber(input, country) ?? input;
}
