import assert from "node:assert/strict";
import test from "node:test";

import { adminBillingSeed } from "../data/static/admin-records.ts";
import { customerCartPricing } from "../data/static/customer-cart.ts";
import { customerMenu } from "../data/static/customer-menu.ts";

import { suggestCustomerMeals } from "./customer-meal-plan.ts";
import { orderPricing } from "./order-pricing.ts";

const options = {
  diners: 2,
  perDiner: 750,
  vegetarian: true,
  mild: true,
  cart: {},
  itemInstructions: {},
};

test("meal suggestions respect dietary filters and the total budget after charges", () => {
  const billing = { ...adminBillingSeed, serviceFee: "10", chargeMode: "percent", roundOff: true };
  const meals = suggestCustomerMeals({ ...customerMenu, billing }, options);

  assert.ok(meals.length);
  for (const meal of meals) {
    assert.ok(
      meal.lines.every(
        ({ item }) => item.dietaryLabel === "Vegetarian" && item.spiceLabel === "Mild",
      ),
    );
    assert.equal(meal.lines[0].quantity, options.diners);
    const subtotal = meal.lines.reduce((sum, { item, quantity }) => sum + item.price * quantity, 0);
    assert.equal(meal.total, orderPricing(subtotal, billing).total);
    assert.ok(meal.total <= options.perDiner * options.diners);
  }
});

test("meal suggestions skip unavailable and configured dishes and keep existing notes and quantities", () => {
  const [main, starter, extra] = ["dhaba-style-dal", "achari-paneer-tikka", "fresh-lime-soda"];
  const menu = {
    ...customerMenu,
    items: customerMenu.items.map((item) =>
      item.id === "dal-makhani"
        ? { ...item, available: false }
        : item.id === "butter-chicken"
          ? { ...item, optionGroups: [{ id: "size" }] }
          : item.id === "vegetable-biryani"
            ? { ...item, visible: false }
            : item,
    ),
  };

  const meals = suggestCustomerMeals(menu, {
    ...options,
    perDiner: 1500,
    mild: false,
    vegetarian: false,
    cart: { [main]: customerCartPricing.maximumItemQuantity - 1, [starter]: 1 },
    itemInstructions: { [starter]: "Keep separate", [extra]: "No ice" },
  });
  assert.ok(meals.length);
  const excluded = [main, starter, extra, "dal-makhani", "butter-chicken", "vegetable-biryani"];
  assert.ok(meals.every((meal) => meal.lines.every(({ item }) => !excluded.includes(item.id))));
  assert.deepEqual(suggestCustomerMeals(menu, { ...options, perDiner: 20 }), []);
});
