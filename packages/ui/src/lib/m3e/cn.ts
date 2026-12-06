/**
 * `cn` taught the M3 Expressive utilities, so it doesn't mistake
 * `text-label-large` (a font size) for a text color and drop `text-on-primary`.
 *
 * All shared product components use this helper too. Both shadcn registry
 * configurations point their utility alias here, keeping future additions
 * on the same class-merging rules without a Vite-only alias.
 */
import { createCn } from "cn/config";

const TYPE_ROLES = ["display", "headline", "title", "body", "label"];
const TYPE_SIZES = ["large", "medium", "small"];
const typeScale = [
  ...TYPE_ROLES.flatMap((r) => TYPE_SIZES.flatMap((s) => [`${r}-${s}`, `${r}-${s}-emphasized`])),
  "control-label",
  "control-label-large",
  "control-value",
  "control-value-compact",
  "control-supporting",
];

export const cn: ReturnType<typeof createCn> = createCn({
  extend: {
    theme: {
      spacing: [
        "control-xs",
        "control-sm",
        "control-md",
        "control-lg",
        "control-compact",
        "control-standard",
        "control-padding-inline-compact",
        "control-padding-inline-standard",
        "control-padding-inline-wide",
        "control-padding-block-compact",
        "control-padding-block-standard",
        "control-padding-block-wide",
        "control-icon-compact",
        "control-icon-standard",
        "control-icon-gap",
        "control-padding-with-icon-compact",
        "control-padding-with-icon-standard",
      ],
      radius: ["control-field", "control-round"],
    },
    classGroups: {
      "font-size": [{ text: typeScale }],
      shadow: [
        {
          shadow: [
            "elevation-0",
            "elevation-1",
            "elevation-2",
            "elevation-3",
            "elevation-4",
            "elevation-5",
          ],
        },
      ],
      "state-layer": ["state-layer", "state-layer-circle"],
      "state-layer-color": [{ "state-layer": [(v: string) => v !== "circle"] }],
      "ripple-color": [{ ripple: [() => true] }],
      motion: [
        {
          motion: [
            "spatial-fast",
            "spatial-default",
            "spatial-slow",
            "effects-fast",
            "effects-default",
            "effects-slow",
          ],
        },
      ],
    },
  },
});

// "cn/engine" is not aliased, so this does not import this module back
export { clsx, twJoin } from "cn/engine";
