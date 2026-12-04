import assert from "node:assert/strict";
import test from "node:test";

import { emptyOnboardingBusinessDetails } from "../data/static/onboarding-business-details.ts";

import {
  onboardingBusinessDetailsSchema,
  onboardingWhatsapp,
  validateOnboardingBusinessDetails,
} from "./onboarding-business-details.ts";
const valid = {
  ...emptyOnboardingBusinessDetails,
  country: "IN",
  currency: "INR",
  name: "Green Table",
  businessType: "restaurant",
  address: "12 Market Road",
  phone: "+91 98765 43210",
};
const contact = (phone, label = "Front desk", id = phone) => ({ id, label, phone });

test("contact email is optional and validates only a supplied address", () => {
  for (const email of ["", "   ", "hello@example.com"])
    assert.deepEqual(validateOnboardingBusinessDetails({ ...valid, email }), {});
  assert.ok(validateOnboardingBusinessDetails({ ...valid, email: "invalid" }, "contact").email);
  assert.deepEqual(
    validateOnboardingBusinessDetails({ ...valid, email: "invalid" }, "restaurant"),
    {},
  );
  const { email, ...legacy } = valid;
  assert.equal(onboardingBusinessDetailsSchema.parse(legacy).email, "");
});

test("completion requires country, currency, restaurant name, supported type, address and primary phone", () => {
  for (const key of ["country", "currency", "name", "businessType", "address", "phone"])
    assert.ok(validateOnboardingBusinessDetails({ ...valid, [key]: "   " })[key]);
  assert.ok(
    validateOnboardingBusinessDetails({ ...valid, businessType: "unsupported" }).businessType,
  );
  assert.ok(validateOnboardingBusinessDetails({ ...valid, address: "x".repeat(241) }).address);
  for (const phone of ["", "abc", "123"])
    assert.ok(
      validateOnboardingBusinessDetails({
        ...valid,
        phone,
        additionalPhones: [contact("+44 2079460958")],
      }).phone,
    );
  assert.deepEqual(validateOnboardingBusinessDetails(valid), {});
});
test("restaurant step validates its fields without requiring contact details early", () => {
  assert.deepEqual(validateOnboardingBusinessDetails({ ...valid, phone: "" }, "restaurant"), {});
  for (const key of ["country", "currency", "name", "businessType", "address"]) {
    assert.ok(validateOnboardingBusinessDetails({ ...valid, [key]: "" }, "restaurant")[key]);
    assert.equal(
      validateOnboardingBusinessDetails({ ...valid, [key]: "" }, "contact")[key],
      undefined,
    );
  }
  assert.ok(validateOnboardingBusinessDetails({ ...valid, phone: "" }, "contact").phone);
});
test("earlier drafts restore entered restaurant and contact details with unselected locale fields", () => {
  const { country, currency, ...legacy } = valid;
  const restored = onboardingBusinessDetailsSchema.parse(legacy);
  assert.equal(restored.name, valid.name);
  assert.equal(restored.phone, valid.phone);
  assert.equal(restored.country, "");
  assert.equal(restored.currency, "");
});
test("two optional contacts retain labels, validate numbers and reject duplicates", () => {
  const value = {
    ...valid,
    additionalPhones: [contact("9601443903"), contact("+91 98765 43211", "Manager")],
  };
  assert.deepEqual(validateOnboardingBusinessDetails(value), {});
  assert.deepEqual(onboardingBusinessDetailsSchema.parse(JSON.parse(JSON.stringify(value))), value);
  assert.ok(
    validateOnboardingBusinessDetails({ ...valid, additionalPhones: [contact(valid.phone)] })
      .additionalPhone0,
  );
  assert.ok(
    validateOnboardingBusinessDetails({ ...valid, additionalPhones: [contact("bad")] })
      .additionalPhone0,
  );
  assert.ok(
    validateOnboardingBusinessDetails({
      ...valid,
      additionalPhones: [contact("+44 2079460958", "")],
    }).contactLabel0,
  );
  assert.ok(
    validateOnboardingBusinessDetails({
      ...valid,
      additionalPhones: [contact("", "Manager", "blank")],
    }).additionalPhone0,
  );
  assert.ok(
    validateOnboardingBusinessDetails({
      ...value,
      additionalPhones: [...value.additionalPhones, contact("+44 2079460960")],
    }).additionalPhone2,
  );
});
test("legacy drafts migrate phone strings and retain a populated third contact for explicit deletion", () => {
  const legacy = {
    ...valid,
    additionalPhones: ["+44 2079460958", "+44 2079460959", "+44 2079460960"],
  };
  const restored = onboardingBusinessDetailsSchema.parse(legacy);
  assert.equal(restored.additionalPhones[0].phone, legacy.additionalPhones[0]);
  assert.equal(restored.additionalPhones[0].label, "");
  assert.equal(restored.additionalPhones.length, 3);
  assert.ok(validateOnboardingBusinessDetails(restored).additionalPhone2);
  assert.equal(
    onboardingBusinessDetailsSchema.parse({ ...legacy, additionalPhones: ["", "", ""] })
      .additionalPhones.length,
    2,
  );
  assert.equal(onboardingBusinessDetailsSchema.safeParse({ name: "broken" }).success, false);
});
test("WhatsApp follows primary edits and preserves the separate optional number", () => {
  const value = { ...valid, whatsapp: "+44 2079460958", primaryIsWhatsapp: true };
  assert.equal(onboardingWhatsapp(value), valid.phone);
  assert.equal(onboardingWhatsapp({ ...value, phone: "+91 98765 43211" }), "+91 98765 43211");
  assert.equal(onboardingWhatsapp({ ...value, primaryIsWhatsapp: false }), value.whatsapp);
  assert.equal(validateOnboardingBusinessDetails({ ...value, phone: "123" }).whatsapp, undefined);
  assert.ok(
    validateOnboardingBusinessDetails({ ...value, primaryIsWhatsapp: false, whatsapp: "bad" })
      .whatsapp,
  );
  const { primaryIsWhatsapp, ...legacy } = value;
  assert.equal(onboardingBusinessDetailsSchema.parse(legacy).primaryIsWhatsapp, true);
  assert.equal(emptyOnboardingBusinessDetails.primaryIsWhatsapp, true);
  assert.equal(
    onboardingBusinessDetailsSchema.parse({ ...legacy, primaryIsWhatsapp: false })
      .primaryIsWhatsapp,
    false,
  );
});

test("phone validation accepts formatted numbers and rejects invalid or repeated digits in every phone field", () => {
  for (const [country, currency, phone] of [
    ["IN", "INR", "9601443903"],
    ["GB", "GBP", "+44 (20) 7946-0958"],
    ["US", "USD", "2025550123"],
  ])
    assert.deepEqual(validateOnboardingBusinessDetails({ ...valid, country, currency, phone }), {});
  for (const phone of [
    "+44 (20) 7946-0958",
    "+1 202 555 0123",
    "0000000000",
    "9999999999",
    "+91 phone",
    "++919876543210",
    "1234567890123456",
    "+91" + " ".repeat(40) + "9876543210",
  ]) {
    assert.ok(validateOnboardingBusinessDetails({ ...valid, phone }).phone);
    assert.ok(
      validateOnboardingBusinessDetails({ ...valid, primaryIsWhatsapp: false, whatsapp: phone })
        .whatsapp,
    );
    assert.ok(
      validateOnboardingBusinessDetails({ ...valid, additionalPhones: [contact(phone)] })
        .additionalPhone0,
    );
  }
  assert.ok(
    validateOnboardingBusinessDetails({
      ...valid,
      additionalPhones: [contact("+91 (98765) 43210")],
    }).additionalPhone0,
  );
  assert.ok(
    validateOnboardingBusinessDetails({
      ...valid,
      additionalPhones: [contact("+44 2079460958", "x".repeat(51))],
    }).contactLabel0,
  );
  assert.deepEqual(
    validateOnboardingBusinessDetails({ ...valid, additionalPhones: [contact("", "", "empty")] }),
    {},
  );
  assert.equal(
    onboardingBusinessDetailsSchema.safeParse({ ...valid, additionalPhones: [null] }).success,
    false,
  );
});
