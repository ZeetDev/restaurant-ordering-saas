/** ISO 3166-1 country/territory codes, with English labels from Unicode CLDR via Intl.
 * References: https://www.iso.org/iso-3166-country-codes.html
 * https://www.unicode.org/reports/tr35/tr35-info.html
 * Currency availability and fractional digits were captured from Node 24 Intl (ECMA-402).
 * https://tc39.es/ecma402/#sec-intl.supportedvaluesof
 * https://tc39.es/ecma402/#sec-currencydigits
 * These are display/validation options, never exchange-rate or payment-provider support.
 */
export const businessCountries: { value: string; label: string }[] = [
  {
    value: "AF",
    label: "Afghanistan",
  },
  {
    value: "AX",
    label: "Åland Islands",
  },
  {
    value: "AL",
    label: "Albania",
  },
  {
    value: "DZ",
    label: "Algeria",
  },
  {
    value: "AS",
    label: "American Samoa",
  },
  {
    value: "AD",
    label: "Andorra",
  },
  {
    value: "AO",
    label: "Angola",
  },
  {
    value: "AI",
    label: "Anguilla",
  },
  {
    value: "AQ",
    label: "Antarctica",
  },
  {
    value: "AG",
    label: "Antigua & Barbuda",
  },
  {
    value: "AR",
    label: "Argentina",
  },
  {
    value: "AM",
    label: "Armenia",
  },
  {
    value: "AW",
    label: "Aruba",
  },
  {
    value: "AU",
    label: "Australia",
  },
  {
    value: "AT",
    label: "Austria",
  },
  {
    value: "AZ",
    label: "Azerbaijan",
  },
  {
    value: "BS",
    label: "Bahamas",
  },
  {
    value: "BH",
    label: "Bahrain",
  },
  {
    value: "BD",
    label: "Bangladesh",
  },
  {
    value: "BB",
    label: "Barbados",
  },
  {
    value: "BY",
    label: "Belarus",
  },
  {
    value: "BE",
    label: "Belgium",
  },
  {
    value: "BZ",
    label: "Belize",
  },
  {
    value: "BJ",
    label: "Benin",
  },
  {
    value: "BM",
    label: "Bermuda",
  },
  {
    value: "BT",
    label: "Bhutan",
  },
  {
    value: "BO",
    label: "Bolivia",
  },
  {
    value: "BA",
    label: "Bosnia & Herzegovina",
  },
  {
    value: "BW",
    label: "Botswana",
  },
  {
    value: "BV",
    label: "Bouvet Island",
  },
  {
    value: "BR",
    label: "Brazil",
  },
  {
    value: "IO",
    label: "British Indian Ocean Territory",
  },
  {
    value: "VG",
    label: "British Virgin Islands",
  },
  {
    value: "BN",
    label: "Brunei",
  },
  {
    value: "BG",
    label: "Bulgaria",
  },
  {
    value: "BF",
    label: "Burkina Faso",
  },
  {
    value: "BI",
    label: "Burundi",
  },
  {
    value: "KH",
    label: "Cambodia",
  },
  {
    value: "CM",
    label: "Cameroon",
  },
  {
    value: "CA",
    label: "Canada",
  },
  {
    value: "CV",
    label: "Cape Verde",
  },
  {
    value: "BQ",
    label: "Caribbean Netherlands",
  },
  {
    value: "KY",
    label: "Cayman Islands",
  },
  {
    value: "CF",
    label: "Central African Republic",
  },
  {
    value: "TD",
    label: "Chad",
  },
  {
    value: "CL",
    label: "Chile",
  },
  {
    value: "CN",
    label: "China",
  },
  {
    value: "CX",
    label: "Christmas Island",
  },
  {
    value: "CC",
    label: "Cocos (Keeling) Islands",
  },
  {
    value: "CO",
    label: "Colombia",
  },
  {
    value: "KM",
    label: "Comoros",
  },
  {
    value: "CG",
    label: "Congo - Brazzaville",
  },
  {
    value: "CD",
    label: "Congo - Kinshasa",
  },
  {
    value: "CK",
    label: "Cook Islands",
  },
  {
    value: "CR",
    label: "Costa Rica",
  },
  {
    value: "CI",
    label: "Côte d’Ivoire",
  },
  {
    value: "HR",
    label: "Croatia",
  },
  {
    value: "CU",
    label: "Cuba",
  },
  {
    value: "CW",
    label: "Curaçao",
  },
  {
    value: "CY",
    label: "Cyprus",
  },
  {
    value: "CZ",
    label: "Czechia",
  },
  {
    value: "DK",
    label: "Denmark",
  },
  {
    value: "DJ",
    label: "Djibouti",
  },
  {
    value: "DM",
    label: "Dominica",
  },
  {
    value: "DO",
    label: "Dominican Republic",
  },
  {
    value: "EC",
    label: "Ecuador",
  },
  {
    value: "EG",
    label: "Egypt",
  },
  {
    value: "SV",
    label: "El Salvador",
  },
  {
    value: "GQ",
    label: "Equatorial Guinea",
  },
  {
    value: "ER",
    label: "Eritrea",
  },
  {
    value: "EE",
    label: "Estonia",
  },
  {
    value: "SZ",
    label: "Eswatini",
  },
  {
    value: "ET",
    label: "Ethiopia",
  },
  {
    value: "FK",
    label: "Falkland Islands",
  },
  {
    value: "FO",
    label: "Faroe Islands",
  },
  {
    value: "FJ",
    label: "Fiji",
  },
  {
    value: "FI",
    label: "Finland",
  },
  {
    value: "FR",
    label: "France",
  },
  {
    value: "GF",
    label: "French Guiana",
  },
  {
    value: "PF",
    label: "French Polynesia",
  },
  {
    value: "TF",
    label: "French Southern Territories",
  },
  {
    value: "GA",
    label: "Gabon",
  },
  {
    value: "GM",
    label: "Gambia",
  },
  {
    value: "GE",
    label: "Georgia",
  },
  {
    value: "DE",
    label: "Germany",
  },
  {
    value: "GH",
    label: "Ghana",
  },
  {
    value: "GI",
    label: "Gibraltar",
  },
  {
    value: "GR",
    label: "Greece",
  },
  {
    value: "GL",
    label: "Greenland",
  },
  {
    value: "GD",
    label: "Grenada",
  },
  {
    value: "GP",
    label: "Guadeloupe",
  },
  {
    value: "GU",
    label: "Guam",
  },
  {
    value: "GT",
    label: "Guatemala",
  },
  {
    value: "GG",
    label: "Guernsey",
  },
  {
    value: "GN",
    label: "Guinea",
  },
  {
    value: "GW",
    label: "Guinea-Bissau",
  },
  {
    value: "GY",
    label: "Guyana",
  },
  {
    value: "HT",
    label: "Haiti",
  },
  {
    value: "HM",
    label: "Heard & McDonald Islands",
  },
  {
    value: "HN",
    label: "Honduras",
  },
  {
    value: "HK",
    label: "Hong Kong SAR China",
  },
  {
    value: "HU",
    label: "Hungary",
  },
  {
    value: "IS",
    label: "Iceland",
  },
  {
    value: "IN",
    label: "India",
  },
  {
    value: "ID",
    label: "Indonesia",
  },
  {
    value: "IR",
    label: "Iran",
  },
  {
    value: "IQ",
    label: "Iraq",
  },
  {
    value: "IE",
    label: "Ireland",
  },
  {
    value: "IM",
    label: "Isle of Man",
  },
  {
    value: "IL",
    label: "Israel",
  },
  {
    value: "IT",
    label: "Italy",
  },
  {
    value: "JM",
    label: "Jamaica",
  },
  {
    value: "JP",
    label: "Japan",
  },
  {
    value: "JE",
    label: "Jersey",
  },
  {
    value: "JO",
    label: "Jordan",
  },
  {
    value: "KZ",
    label: "Kazakhstan",
  },
  {
    value: "KE",
    label: "Kenya",
  },
  {
    value: "KI",
    label: "Kiribati",
  },
  {
    value: "KW",
    label: "Kuwait",
  },
  {
    value: "KG",
    label: "Kyrgyzstan",
  },
  {
    value: "LA",
    label: "Laos",
  },
  {
    value: "LV",
    label: "Latvia",
  },
  {
    value: "LB",
    label: "Lebanon",
  },
  {
    value: "LS",
    label: "Lesotho",
  },
  {
    value: "LR",
    label: "Liberia",
  },
  {
    value: "LY",
    label: "Libya",
  },
  {
    value: "LI",
    label: "Liechtenstein",
  },
  {
    value: "LT",
    label: "Lithuania",
  },
  {
    value: "LU",
    label: "Luxembourg",
  },
  {
    value: "MO",
    label: "Macao SAR China",
  },
  {
    value: "MG",
    label: "Madagascar",
  },
  {
    value: "MW",
    label: "Malawi",
  },
  {
    value: "MY",
    label: "Malaysia",
  },
  {
    value: "MV",
    label: "Maldives",
  },
  {
    value: "ML",
    label: "Mali",
  },
  {
    value: "MT",
    label: "Malta",
  },
  {
    value: "MH",
    label: "Marshall Islands",
  },
  {
    value: "MQ",
    label: "Martinique",
  },
  {
    value: "MR",
    label: "Mauritania",
  },
  {
    value: "MU",
    label: "Mauritius",
  },
  {
    value: "YT",
    label: "Mayotte",
  },
  {
    value: "MX",
    label: "Mexico",
  },
  {
    value: "FM",
    label: "Micronesia",
  },
  {
    value: "MD",
    label: "Moldova",
  },
  {
    value: "MC",
    label: "Monaco",
  },
  {
    value: "MN",
    label: "Mongolia",
  },
  {
    value: "ME",
    label: "Montenegro",
  },
  {
    value: "MS",
    label: "Montserrat",
  },
  {
    value: "MA",
    label: "Morocco",
  },
  {
    value: "MZ",
    label: "Mozambique",
  },
  {
    value: "MM",
    label: "Myanmar (Burma)",
  },
  {
    value: "NA",
    label: "Namibia",
  },
  {
    value: "NR",
    label: "Nauru",
  },
  {
    value: "NP",
    label: "Nepal",
  },
  {
    value: "NL",
    label: "Netherlands",
  },
  {
    value: "NC",
    label: "New Caledonia",
  },
  {
    value: "NZ",
    label: "New Zealand",
  },
  {
    value: "NI",
    label: "Nicaragua",
  },
  {
    value: "NE",
    label: "Niger",
  },
  {
    value: "NG",
    label: "Nigeria",
  },
  {
    value: "NU",
    label: "Niue",
  },
  {
    value: "NF",
    label: "Norfolk Island",
  },
  {
    value: "KP",
    label: "North Korea",
  },
  {
    value: "MK",
    label: "North Macedonia",
  },
  {
    value: "MP",
    label: "Northern Mariana Islands",
  },
  {
    value: "NO",
    label: "Norway",
  },
  {
    value: "OM",
    label: "Oman",
  },
  {
    value: "PK",
    label: "Pakistan",
  },
  {
    value: "PW",
    label: "Palau",
  },
  {
    value: "PS",
    label: "Palestinian Territories",
  },
  {
    value: "PA",
    label: "Panama",
  },
  {
    value: "PG",
    label: "Papua New Guinea",
  },
  {
    value: "PY",
    label: "Paraguay",
  },
  {
    value: "PE",
    label: "Peru",
  },
  {
    value: "PH",
    label: "Philippines",
  },
  {
    value: "PN",
    label: "Pitcairn Islands",
  },
  {
    value: "PL",
    label: "Poland",
  },
  {
    value: "PT",
    label: "Portugal",
  },
  {
    value: "PR",
    label: "Puerto Rico",
  },
  {
    value: "QA",
    label: "Qatar",
  },
  {
    value: "RE",
    label: "Réunion",
  },
  {
    value: "RO",
    label: "Romania",
  },
  {
    value: "RU",
    label: "Russia",
  },
  {
    value: "RW",
    label: "Rwanda",
  },
  {
    value: "WS",
    label: "Samoa",
  },
  {
    value: "SM",
    label: "San Marino",
  },
  {
    value: "ST",
    label: "São Tomé & Príncipe",
  },
  {
    value: "SA",
    label: "Saudi Arabia",
  },
  {
    value: "SN",
    label: "Senegal",
  },
  {
    value: "RS",
    label: "Serbia",
  },
  {
    value: "SC",
    label: "Seychelles",
  },
  {
    value: "SL",
    label: "Sierra Leone",
  },
  {
    value: "SG",
    label: "Singapore",
  },
  {
    value: "SX",
    label: "Sint Maarten",
  },
  {
    value: "SK",
    label: "Slovakia",
  },
  {
    value: "SI",
    label: "Slovenia",
  },
  {
    value: "SB",
    label: "Solomon Islands",
  },
  {
    value: "SO",
    label: "Somalia",
  },
  {
    value: "ZA",
    label: "South Africa",
  },
  {
    value: "GS",
    label: "South Georgia & South Sandwich Islands",
  },
  {
    value: "KR",
    label: "South Korea",
  },
  {
    value: "SS",
    label: "South Sudan",
  },
  {
    value: "ES",
    label: "Spain",
  },
  {
    value: "LK",
    label: "Sri Lanka",
  },
  {
    value: "BL",
    label: "St. Barthélemy",
  },
  {
    value: "SH",
    label: "St. Helena",
  },
  {
    value: "KN",
    label: "St. Kitts & Nevis",
  },
  {
    value: "LC",
    label: "St. Lucia",
  },
  {
    value: "MF",
    label: "St. Martin",
  },
  {
    value: "PM",
    label: "St. Pierre & Miquelon",
  },
  {
    value: "VC",
    label: "St. Vincent & Grenadines",
  },
  {
    value: "SD",
    label: "Sudan",
  },
  {
    value: "SR",
    label: "Suriname",
  },
  {
    value: "SJ",
    label: "Svalbard & Jan Mayen",
  },
  {
    value: "SE",
    label: "Sweden",
  },
  {
    value: "CH",
    label: "Switzerland",
  },
  {
    value: "SY",
    label: "Syria",
  },
  {
    value: "TW",
    label: "Taiwan",
  },
  {
    value: "TJ",
    label: "Tajikistan",
  },
  {
    value: "TZ",
    label: "Tanzania",
  },
  {
    value: "TH",
    label: "Thailand",
  },
  {
    value: "TL",
    label: "Timor-Leste",
  },
  {
    value: "TG",
    label: "Togo",
  },
  {
    value: "TK",
    label: "Tokelau",
  },
  {
    value: "TO",
    label: "Tonga",
  },
  {
    value: "TT",
    label: "Trinidad & Tobago",
  },
  {
    value: "TN",
    label: "Tunisia",
  },
  {
    value: "TR",
    label: "Türkiye",
  },
  {
    value: "TM",
    label: "Turkmenistan",
  },
  {
    value: "TC",
    label: "Turks & Caicos Islands",
  },
  {
    value: "TV",
    label: "Tuvalu",
  },
  {
    value: "UM",
    label: "U.S. Outlying Islands",
  },
  {
    value: "VI",
    label: "U.S. Virgin Islands",
  },
  {
    value: "UG",
    label: "Uganda",
  },
  {
    value: "UA",
    label: "Ukraine",
  },
  {
    value: "AE",
    label: "United Arab Emirates",
  },
  {
    value: "GB",
    label: "United Kingdom",
  },
  {
    value: "US",
    label: "United States",
  },
  {
    value: "UY",
    label: "Uruguay",
  },
  {
    value: "UZ",
    label: "Uzbekistan",
  },
  {
    value: "VU",
    label: "Vanuatu",
  },
  {
    value: "VA",
    label: "Vatican City",
  },
  {
    value: "VE",
    label: "Venezuela",
  },
  {
    value: "VN",
    label: "Vietnam",
  },
  {
    value: "WF",
    label: "Wallis & Futuna",
  },
  {
    value: "EH",
    label: "Western Sahara",
  },
  {
    value: "YE",
    label: "Yemen",
  },
  {
    value: "ZM",
    label: "Zambia",
  },
  {
    value: "ZW",
    label: "Zimbabwe",
  },
];

export const businessCurrencies: { value: string; label: string; digits: number }[] = [
  {
    value: "AED",
    label: "AED · United Arab Emirates Dirham",
    digits: 2,
  },
  {
    value: "AFN",
    label: "AFN · Afghan Afghani",
    digits: 0,
  },
  {
    value: "ALL",
    label: "ALL · Albanian Lek",
    digits: 0,
  },
  {
    value: "AMD",
    label: "AMD · Armenian Dram",
    digits: 2,
  },
  {
    value: "ANG",
    label: "ANG · Netherlands Antillean Guilder",
    digits: 2,
  },
  {
    value: "AOA",
    label: "AOA · Angolan Kwanza",
    digits: 2,
  },
  {
    value: "ARS",
    label: "ARS · Argentine Peso",
    digits: 2,
  },
  {
    value: "AUD",
    label: "AUD · Australian Dollar",
    digits: 2,
  },
  {
    value: "AWG",
    label: "AWG · Aruban Florin",
    digits: 2,
  },
  {
    value: "AZN",
    label: "AZN · Azerbaijani Manat",
    digits: 2,
  },
  {
    value: "BAM",
    label: "BAM · Bosnia-Herzegovina Convertible Mark",
    digits: 2,
  },
  {
    value: "BBD",
    label: "BBD · Barbadian Dollar",
    digits: 2,
  },
  {
    value: "BDT",
    label: "BDT · Bangladeshi Taka",
    digits: 2,
  },
  {
    value: "BGN",
    label: "BGN · Bulgarian Lev",
    digits: 2,
  },
  {
    value: "BHD",
    label: "BHD · Bahraini Dinar",
    digits: 3,
  },
  {
    value: "BIF",
    label: "BIF · Burundian Franc",
    digits: 0,
  },
  {
    value: "BMD",
    label: "BMD · Bermudan Dollar",
    digits: 2,
  },
  {
    value: "BND",
    label: "BND · Brunei Dollar",
    digits: 2,
  },
  {
    value: "BOB",
    label: "BOB · Bolivian Boliviano",
    digits: 2,
  },
  {
    value: "BRL",
    label: "BRL · Brazilian Real",
    digits: 2,
  },
  {
    value: "BSD",
    label: "BSD · Bahamian Dollar",
    digits: 2,
  },
  {
    value: "BTN",
    label: "BTN · Bhutanese Ngultrum",
    digits: 2,
  },
  {
    value: "BWP",
    label: "BWP · Botswanan Pula",
    digits: 2,
  },
  {
    value: "BYN",
    label: "BYN · Belarusian Ruble",
    digits: 2,
  },
  {
    value: "BZD",
    label: "BZD · Belize Dollar",
    digits: 2,
  },
  {
    value: "CAD",
    label: "CAD · Canadian Dollar",
    digits: 2,
  },
  {
    value: "CDF",
    label: "CDF · Congolese Franc",
    digits: 2,
  },
  {
    value: "CHF",
    label: "CHF · Swiss Franc",
    digits: 2,
  },
  {
    value: "CLP",
    label: "CLP · Chilean Peso",
    digits: 0,
  },
  {
    value: "CNY",
    label: "CNY · Chinese Yuan",
    digits: 2,
  },
  {
    value: "COP",
    label: "COP · Colombian Peso",
    digits: 2,
  },
  {
    value: "CRC",
    label: "CRC · Costa Rican Colón",
    digits: 2,
  },
  {
    value: "CUC",
    label: "CUC · Cuban Convertible Peso",
    digits: 2,
  },
  {
    value: "CUP",
    label: "CUP · Cuban Peso",
    digits: 2,
  },
  {
    value: "CVE",
    label: "CVE · Cape Verdean Escudo",
    digits: 2,
  },
  {
    value: "CZK",
    label: "CZK · Czech Koruna",
    digits: 2,
  },
  {
    value: "DJF",
    label: "DJF · Djiboutian Franc",
    digits: 0,
  },
  {
    value: "DKK",
    label: "DKK · Danish Krone",
    digits: 2,
  },
  {
    value: "DOP",
    label: "DOP · Dominican Peso",
    digits: 2,
  },
  {
    value: "DZD",
    label: "DZD · Algerian Dinar",
    digits: 2,
  },
  {
    value: "EGP",
    label: "EGP · Egyptian Pound",
    digits: 2,
  },
  {
    value: "ERN",
    label: "ERN · Eritrean Nakfa",
    digits: 2,
  },
  {
    value: "ETB",
    label: "ETB · Ethiopian Birr",
    digits: 2,
  },
  {
    value: "EUR",
    label: "EUR · Euro",
    digits: 2,
  },
  {
    value: "FJD",
    label: "FJD · Fijian Dollar",
    digits: 2,
  },
  {
    value: "FKP",
    label: "FKP · Falkland Islands Pound",
    digits: 2,
  },
  {
    value: "GBP",
    label: "GBP · British Pound",
    digits: 2,
  },
  {
    value: "GEL",
    label: "GEL · Georgian Lari",
    digits: 2,
  },
  {
    value: "GHS",
    label: "GHS · Ghanaian Cedi",
    digits: 2,
  },
  {
    value: "GIP",
    label: "GIP · Gibraltar Pound",
    digits: 2,
  },
  {
    value: "GMD",
    label: "GMD · Gambian Dalasi",
    digits: 2,
  },
  {
    value: "GNF",
    label: "GNF · Guinean Franc",
    digits: 0,
  },
  {
    value: "GTQ",
    label: "GTQ · Guatemalan Quetzal",
    digits: 2,
  },
  {
    value: "GYD",
    label: "GYD · Guyanaese Dollar",
    digits: 2,
  },
  {
    value: "HKD",
    label: "HKD · Hong Kong Dollar",
    digits: 2,
  },
  {
    value: "HNL",
    label: "HNL · Honduran Lempira",
    digits: 2,
  },
  {
    value: "HRK",
    label: "HRK · Croatian Kuna",
    digits: 2,
  },
  {
    value: "HTG",
    label: "HTG · Haitian Gourde",
    digits: 2,
  },
  {
    value: "HUF",
    label: "HUF · Hungarian Forint",
    digits: 2,
  },
  {
    value: "IDR",
    label: "IDR · Indonesian Rupiah",
    digits: 2,
  },
  {
    value: "ILS",
    label: "ILS · Israeli New Shekel",
    digits: 2,
  },
  {
    value: "INR",
    label: "INR · Indian Rupee",
    digits: 2,
  },
  {
    value: "IQD",
    label: "IQD · Iraqi Dinar",
    digits: 0,
  },
  {
    value: "IRR",
    label: "IRR · Iranian Rial",
    digits: 0,
  },
  {
    value: "ISK",
    label: "ISK · Icelandic Króna",
    digits: 0,
  },
  {
    value: "JMD",
    label: "JMD · Jamaican Dollar",
    digits: 2,
  },
  {
    value: "JOD",
    label: "JOD · Jordanian Dinar",
    digits: 3,
  },
  {
    value: "JPY",
    label: "JPY · Japanese Yen",
    digits: 0,
  },
  {
    value: "KES",
    label: "KES · Kenyan Shilling",
    digits: 2,
  },
  {
    value: "KGS",
    label: "KGS · Kyrgystani Som",
    digits: 2,
  },
  {
    value: "KHR",
    label: "KHR · Cambodian Riel",
    digits: 2,
  },
  {
    value: "KMF",
    label: "KMF · Comorian Franc",
    digits: 0,
  },
  {
    value: "KPW",
    label: "KPW · North Korean Won",
    digits: 0,
  },
  {
    value: "KRW",
    label: "KRW · South Korean Won",
    digits: 0,
  },
  {
    value: "KWD",
    label: "KWD · Kuwaiti Dinar",
    digits: 3,
  },
  {
    value: "KYD",
    label: "KYD · Cayman Islands Dollar",
    digits: 2,
  },
  {
    value: "KZT",
    label: "KZT · Kazakhstani Tenge",
    digits: 2,
  },
  {
    value: "LAK",
    label: "LAK · Laotian Kip",
    digits: 0,
  },
  {
    value: "LBP",
    label: "LBP · Lebanese Pound",
    digits: 0,
  },
  {
    value: "LKR",
    label: "LKR · Sri Lankan Rupee",
    digits: 2,
  },
  {
    value: "LRD",
    label: "LRD · Liberian Dollar",
    digits: 2,
  },
  {
    value: "LSL",
    label: "LSL · Lesotho Loti",
    digits: 2,
  },
  {
    value: "LYD",
    label: "LYD · Libyan Dinar",
    digits: 3,
  },
  {
    value: "MAD",
    label: "MAD · Moroccan Dirham",
    digits: 2,
  },
  {
    value: "MDL",
    label: "MDL · Moldovan Leu",
    digits: 2,
  },
  {
    value: "MGA",
    label: "MGA · Malagasy Ariary",
    digits: 0,
  },
  {
    value: "MKD",
    label: "MKD · Macedonian Denar",
    digits: 2,
  },
  {
    value: "MMK",
    label: "MMK · Myanmar Kyat",
    digits: 0,
  },
  {
    value: "MNT",
    label: "MNT · Mongolian Tugrik",
    digits: 2,
  },
  {
    value: "MOP",
    label: "MOP · Macanese Pataca",
    digits: 2,
  },
  {
    value: "MRU",
    label: "MRU · Mauritanian Ouguiya",
    digits: 2,
  },
  {
    value: "MUR",
    label: "MUR · Mauritian Rupee",
    digits: 2,
  },
  {
    value: "MVR",
    label: "MVR · Maldivian Rufiyaa",
    digits: 2,
  },
  {
    value: "MWK",
    label: "MWK · Malawian Kwacha",
    digits: 2,
  },
  {
    value: "MXN",
    label: "MXN · Mexican Peso",
    digits: 2,
  },
  {
    value: "MYR",
    label: "MYR · Malaysian Ringgit",
    digits: 2,
  },
  {
    value: "MZN",
    label: "MZN · Mozambican Metical",
    digits: 2,
  },
  {
    value: "NAD",
    label: "NAD · Namibian Dollar",
    digits: 2,
  },
  {
    value: "NGN",
    label: "NGN · Nigerian Naira",
    digits: 2,
  },
  {
    value: "NIO",
    label: "NIO · Nicaraguan Córdoba",
    digits: 2,
  },
  {
    value: "NOK",
    label: "NOK · Norwegian Krone",
    digits: 2,
  },
  {
    value: "NPR",
    label: "NPR · Nepalese Rupee",
    digits: 2,
  },
  {
    value: "NZD",
    label: "NZD · New Zealand Dollar",
    digits: 2,
  },
  {
    value: "OMR",
    label: "OMR · Omani Rial",
    digits: 3,
  },
  {
    value: "PAB",
    label: "PAB · Panamanian Balboa",
    digits: 2,
  },
  {
    value: "PEN",
    label: "PEN · Peruvian Sol",
    digits: 2,
  },
  {
    value: "PGK",
    label: "PGK · Papua New Guinean Kina",
    digits: 2,
  },
  {
    value: "PHP",
    label: "PHP · Philippine Peso",
    digits: 2,
  },
  {
    value: "PKR",
    label: "PKR · Pakistani Rupee",
    digits: 2,
  },
  {
    value: "PLN",
    label: "PLN · Polish Zloty",
    digits: 2,
  },
  {
    value: "PYG",
    label: "PYG · Paraguayan Guarani",
    digits: 0,
  },
  {
    value: "QAR",
    label: "QAR · Qatari Riyal",
    digits: 2,
  },
  {
    value: "RON",
    label: "RON · Romanian Leu",
    digits: 2,
  },
  {
    value: "RSD",
    label: "RSD · Serbian Dinar",
    digits: 0,
  },
  {
    value: "RUB",
    label: "RUB · Russian Ruble",
    digits: 2,
  },
  {
    value: "RWF",
    label: "RWF · Rwandan Franc",
    digits: 0,
  },
  {
    value: "SAR",
    label: "SAR · Saudi Riyal",
    digits: 2,
  },
  {
    value: "SBD",
    label: "SBD · Solomon Islands Dollar",
    digits: 2,
  },
  {
    value: "SCR",
    label: "SCR · Seychellois Rupee",
    digits: 2,
  },
  {
    value: "SDG",
    label: "SDG · Sudanese Pound",
    digits: 2,
  },
  {
    value: "SEK",
    label: "SEK · Swedish Krona",
    digits: 2,
  },
  {
    value: "SGD",
    label: "SGD · Singapore Dollar",
    digits: 2,
  },
  {
    value: "SHP",
    label: "SHP · St. Helena Pound",
    digits: 2,
  },
  {
    value: "SLE",
    label: "SLE · Sierra Leonean Leone",
    digits: 2,
  },
  {
    value: "SLL",
    label: "SLL · Sierra Leonean Leone (1964—2022)",
    digits: 0,
  },
  {
    value: "SOS",
    label: "SOS · Somali Shilling",
    digits: 0,
  },
  {
    value: "SRD",
    label: "SRD · Surinamese Dollar",
    digits: 2,
  },
  {
    value: "SSP",
    label: "SSP · South Sudanese Pound",
    digits: 2,
  },
  {
    value: "STN",
    label: "STN · São Tomé & Príncipe Dobra",
    digits: 2,
  },
  {
    value: "SVC",
    label: "SVC · Salvadoran Colón",
    digits: 2,
  },
  {
    value: "SYP",
    label: "SYP · Syrian Pound",
    digits: 0,
  },
  {
    value: "SZL",
    label: "SZL · Swazi Lilangeni",
    digits: 2,
  },
  {
    value: "THB",
    label: "THB · Thai Baht",
    digits: 2,
  },
  {
    value: "TJS",
    label: "TJS · Tajikistani Somoni",
    digits: 2,
  },
  {
    value: "TMT",
    label: "TMT · Turkmenistani Manat",
    digits: 2,
  },
  {
    value: "TND",
    label: "TND · Tunisian Dinar",
    digits: 3,
  },
  {
    value: "TOP",
    label: "TOP · Tongan Paʻanga",
    digits: 2,
  },
  {
    value: "TRY",
    label: "TRY · Turkish Lira",
    digits: 2,
  },
  {
    value: "TTD",
    label: "TTD · Trinidad & Tobago Dollar",
    digits: 2,
  },
  {
    value: "TWD",
    label: "TWD · New Taiwan Dollar",
    digits: 2,
  },
  {
    value: "TZS",
    label: "TZS · Tanzanian Shilling",
    digits: 2,
  },
  {
    value: "UAH",
    label: "UAH · Ukrainian Hryvnia",
    digits: 2,
  },
  {
    value: "UGX",
    label: "UGX · Ugandan Shilling",
    digits: 0,
  },
  {
    value: "USD",
    label: "USD · US Dollar",
    digits: 2,
  },
  {
    value: "UYU",
    label: "UYU · Uruguayan Peso",
    digits: 2,
  },
  {
    value: "UZS",
    label: "UZS · Uzbekistani Som",
    digits: 2,
  },
  {
    value: "VES",
    label: "VES · Venezuelan Bolívar",
    digits: 2,
  },
  {
    value: "VND",
    label: "VND · Vietnamese Dong",
    digits: 0,
  },
  {
    value: "VUV",
    label: "VUV · Vanuatu Vatu",
    digits: 0,
  },
  {
    value: "WST",
    label: "WST · Samoan Tala",
    digits: 2,
  },
  {
    value: "XAF",
    label: "XAF · Central African CFA Franc",
    digits: 0,
  },
  {
    value: "XCD",
    label: "XCD · East Caribbean Dollar",
    digits: 2,
  },
  {
    value: "XCG",
    label: "XCG · Caribbean guilder",
    digits: 2,
  },
  {
    value: "XDR",
    label: "XDR · Special Drawing Rights",
    digits: 2,
  },
  {
    value: "XOF",
    label: "XOF · West African CFA Franc",
    digits: 0,
  },
  {
    value: "XPF",
    label: "XPF · CFP Franc",
    digits: 0,
  },
  {
    value: "XSU",
    label: "XSU · Sucre",
    digits: 2,
  },
  {
    value: "YER",
    label: "YER · Yemeni Rial",
    digits: 0,
  },
  {
    value: "ZAR",
    label: "ZAR · South African Rand",
    digits: 2,
  },
  {
    value: "ZMW",
    label: "ZMW · Zambian Kwacha",
    digits: 2,
  },
  {
    value: "ZWG",
    label: "ZWG · Zimbabwean Gold",
    digits: 2,
  },
  {
    value: "ZWL",
    label: "ZWL · Zimbabwean Dollar (2009–2024)",
    digits: 2,
  },
];

export const businessTypes = [
  { value: "restaurant", label: "Restaurant" },
  { value: "cafe", label: "Café" },
  { value: "street-food", label: "Street-food stall" },
  { value: "food-truck", label: "Food truck" },
  { value: "bakery", label: "Bakery" },
  { value: "bar", label: "Bar" },
  { value: "takeaway", label: "Takeaway" },
  { value: "other", label: "Other food business" },
] as const;
