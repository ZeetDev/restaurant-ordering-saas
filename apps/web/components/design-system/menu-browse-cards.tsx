"use client";

import { useState } from "react";

import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  MenuBrowseGridCard,
  MenuBrowseListCard,
  type MenuBrowseDish,
  menuBrowseCardStyles,
} from "@/components/customer/customer-menu-browse-card";

const sampleDishes: MenuBrowseDish[] = [
  {
    id: "paneer-tikka",
    name: "Charred paneer tikka",
    price: 320,
    image: "/images/menu/illustrated/paneer-tikka.png",
    imageAlt: "Charred paneer tikka with peppers, onion, and mint chutney",
    dietaryLabel: "Vegetarian",
    spiceLabel: "Medium",
    available: true,
    hasOptions: true,
    href: "/design-system/card?view=guest#menu-browse-dish",
  },
  {
    id: "achari-paneer",
    name: "Achari paneer tikka",
    price: 340,
    image: "/images/menu/illustrated/achari-paneer-tikka.png",
    imageAlt: "Charred paneer cubes with peppers and mint chutney",
    dietaryLabel: "Vegetarian",
    spiceLabel: "Hot",
    available: true,
    hasOptions: false,
    href: "/design-system/card?view=guest#menu-browse-dish",
  },
  {
    id: "butter-chicken",
    name: "Old Delhi butter chicken",
    price: 440,
    image: "/images/menu/illustrated/butter-chicken.png",
    imageAlt: "Butter chicken in a copper bowl with naan and coriander",
    dietaryLabel: "Non-vegetarian",
    spiceLabel: "Mild",
    available: true,
    hasOptions: false,
    href: "/design-system/card?view=guest#menu-browse-dish",
  },
  {
    id: "dal-makhani",
    name: "Overnight dal makhani",
    price: 340,
    image: "/images/menu/illustrated/dal-makhani.png",
    imageAlt: "Creamy black lentil dal makhani with ginger and coriander",
    dietaryLabel: "Vegetarian",
    available: false,
    hasOptions: false,
    href: "/design-system/card?view=guest#menu-browse-dish",
  },
];

export function MenuBrowseCardShowcase() {
  const [quantities, setQuantities] = useState<Record<string, number>>({
    "butter-chicken": 1,
  });

  function setQuantity(id: string, value: number) {
    setQuantities((current) => {
      const next = { ...current };
      if (value <= 0) delete next[id];
      else next[id] = value;
      return next;
    });
  }

  return (
    <section
      id="menu-browse-dish"
      aria-labelledby="menu-browse-heading"
      className="scroll-mt-4 grid gap-8"
    >
      <div className="grid gap-2">
        <Typography as="h3" id="menu-browse-heading" variant="H2">
          Menu browse cards
        </Typography>
        <Typography variant="B2" tone="muted">
          Grid and list tiles for scanning. Name, diet, price, and a plus — no description. Plus
          opens the dish when options are required.
        </Typography>
      </div>

      <section aria-labelledby="menu-browse-grid" className="grid gap-3">
        <Typography as="h4" id="menu-browse-grid" variant="S1">
          Grid view
        </Typography>
        <ul className={menuBrowseCardStyles.gridRack}>
          {sampleDishes.map((dish) => (
            <li key={`grid-${dish.id}`} className="min-w-0">
              <MenuBrowseGridCard
                dish={dish}
                quantity={quantities[dish.id] ?? 0}
                onAdd={() => setQuantity(dish.id, 1)}
                onChangeQuantity={(value) => setQuantity(dish.id, value)}
              />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="menu-browse-list" className="grid gap-3">
        <Typography as="h4" id="menu-browse-list" variant="S1">
          List view
        </Typography>
        <ul className={menuBrowseCardStyles.listRack}>
          {sampleDishes.map((dish) => (
            <li key={`list-${dish.id}`} className="min-w-0">
              <MenuBrowseListCard
                dish={dish}
                quantity={quantities[dish.id] ?? 0}
                onAdd={() => setQuantity(dish.id, 1)}
                onChangeQuantity={(value) => setQuantity(dish.id, value)}
              />
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
