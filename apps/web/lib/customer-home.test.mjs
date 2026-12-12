import assert from "node:assert/strict";
import test from "node:test";

import {
  customerOrderingHours,
  formatCustomerClockTime,
} from "./customer-home.ts";

test("formatCustomerClockTime uses 12-hour labels", () => {
  assert.equal(formatCustomerClockTime("09:00"), "9:00 AM");
  assert.equal(formatCustomerClockTime("22:00"), "10:00 PM");
  assert.equal(formatCustomerClockTime("00:30"), "12:30 AM");
});

test("customerOrderingHours reports open and closed windows", () => {
  const days = [
    { day: "Monday", open: true, from: "09:00", to: "22:00" },
    { day: "Tuesday", open: true, from: "09:00", to: "22:00" },
    { day: "Wednesday", open: true, from: "09:00", to: "22:00" },
    { day: "Thursday", open: true, from: "09:00", to: "22:00" },
    { day: "Friday", open: true, from: "09:00", to: "22:00" },
    { day: "Saturday", open: true, from: "09:00", to: "22:00" },
    { day: "Sunday", open: false, from: "09:00", to: "22:00" },
  ];
  const open = customerOrderingHours(
    days,
    "Asia/Kolkata",
    new Date("2026-12-07T12:30:00+05:30"),
  );
  assert.equal(open?.open, true);
  assert.equal(open?.label, "Open now");
  assert.match(open?.detail ?? "", /9:00 AM–10:00 PM/);

  const closed = customerOrderingHours(
    days,
    "Asia/Kolkata",
    new Date("2026-12-06T12:30:00+05:30"),
  );
  assert.equal(closed?.open, false);
  assert.equal(closed?.label, "Closed");
});
