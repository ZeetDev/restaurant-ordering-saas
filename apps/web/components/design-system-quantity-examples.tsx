"use client";

import { useState } from "react";

import { QuantityControl } from "@workspace/ui/components/quantity-control";

export function DesignSystemQuantityExamples() {
  const [quantity, setQuantity] = useState(0);
  const [limitedQuantity, setLimitedQuantity] = useState(3);
  const [sizes, setSizes] = useState({ xs: 1, sm: 1, md: 1, lg: 1 });
  const [largeQuantity, setLargeQuantity] = useState(105);

  return (
    <div className="grid gap-x-8 gap-y-12 md:grid-cols-2 xl:grid-cols-3">
      <section className="space-y-4 border-t border-border pt-6">
        <h2 className="text-heading font-semibold">Default</h2>
        <p className="text-body text-muted-foreground">
          Starts at zero. Minus becomes available after adding an item.
        </p>
        <QuantityControl label="Demo dish" value={quantity} onValueChange={setQuantity} />
      </section>
      <section className="space-y-4 border-t border-border pt-6">
        <h2 className="text-heading font-semibold">Quantity limit</h2>
        <p className="text-body text-muted-foreground">
          Maximum three items. Plus disables at the limit.
        </p>
        <QuantityControl
          label="Limited dish"
          value={limitedQuantity}
          onValueChange={setLimitedQuantity}
          max={3}
        />
      </section>
      <section className="space-y-4 border-t border-border pt-6">
        <h2 className="text-heading font-semibold">Disabled</h2>
        <p className="text-body text-muted-foreground">
          Both actions disable when changes are unavailable.
        </p>
        <QuantityControl label="Unavailable dish" value={1} onValueChange={() => {}} disabled />
      </section>
      <section className="space-y-6 border-t border-border pt-6 md:col-span-2 xl:col-span-3">
        <div className="space-y-2">
          <h2 className="text-heading font-semibold">Sizes</h2>
          <p className="text-body text-muted-foreground">
            Extra small for compact layouts, small for menu cards, medium for cart rows, and large
            for prominent quantity choices.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-x-12 gap-y-8">
          {(["xs", "sm", "md", "lg"] as const).map((size) => (
            <div key={size} className="space-y-4">
              <h3 className="text-label font-semibold">
                {size === "xs"
                  ? "Extra small · 36 px buttons"
                  : size === "sm"
                    ? "Small · 40 px buttons"
                    : size === "md"
                      ? "Medium · 44 px buttons"
                      : "Large · 52 px buttons"}
              </h3>
              <QuantityControl
                label={`${size} demo dish`}
                size={size}
                value={sizes[size]}
                onValueChange={(value) => setSizes((current) => ({ ...current, [size]: value }))}
              />
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <h3 className="text-label font-semibold">Multi-digit quantities</h3>
          <p className="text-body text-muted-foreground">
            The number column expands with its value. Equal gaps stay on both sides, including above
            100.
          </p>
          <QuantityControl
            label="Bulk dish"
            value={largeQuantity}
            onValueChange={setLargeQuantity}
          />
        </div>
      </section>
    </div>
  );
}
