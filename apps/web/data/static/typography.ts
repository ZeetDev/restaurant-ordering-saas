import type { TypographyVariant } from "@workspace/ui/components/m3e/typography";

export const typographySpecimens: readonly {
  name: string;
  measurements: string;
  variant: TypographyVariant;
  example: string;
  usage: string;
  tabular?: boolean;
}[] = [
  {
    name: "Marketing display",
    measurements: "36/44 phone · 45/52 tablet · 57/64 desktop",
    variant: "Display",
    example: "Good food, better together.",
    usage: "Use for a short landing-page hero.",
  },
  {
    name: "Major page heading",
    measurements: "28/36 phone and tablet · 32/40 desktop",
    variant: "H1",
    example: "Set up your restaurant",
    usage: "Use for sign-in, onboarding, and major public pages.",
  },
  {
    name: "Routine page heading",
    measurements: "24/32 at every width",
    variant: "H2",
    example: "Your cart",
    usage: "Use when the page’s content or next action should lead.",
  },
  {
    name: "Section heading",
    measurements: "22/28 at every width",
    variant: "S1",
    example: "Guest favourites",
    usage: "Use Fraunces for public sections and DM Sans for repeated staff sections.",
  },
  {
    name: "Item title and price",
    measurements: "16/24 at every width",
    variant: "S2",
    tabular: true,
    example: "Paneer tikka · ₹320.00",
    usage: "Use for dish names and primary prices. Right-align columns of comparable amounts.",
  },
  {
    name: "Body and form values",
    measurements: "16/24 at every width",
    variant: "B1",
    example: "Add a note to let the kitchen know how you’d like your order prepared.",
    usage: "Use for reading text, input values, and instructions guests need before acting.",
  },
  {
    name: "Compact text and labels",
    measurements: "14/20 at every width",
    variant: "B2",
    example: "Chargrilled paneer, peppers, and mint chutney.",
    usage:
      "Use for short descriptions and compact staff rows. Standard control labels use the native label weight.",
  },
  {
    name: "Control label",
    measurements: "14/20 at every width",
    variant: "S3",
    example: "Continue to checkout",
    usage: "Use for standalone labels. Native controls supply their own label styling.",
  },
  {
    name: "Final total",
    measurements: "24/32 at every width",
    variant: "Total",
    example: "₹1,280.00",
    usage: "Use for the final amount at checkout or settlement.",
  },
  {
    name: "Caption",
    measurements: "12/16 at every width",
    variant: "Caption",
    example: "Updated 4 minutes ago",
    usage:
      "Use for secondary metadata. Use at least 14/20 for errors, allergens, and payment states.",
  },
  {
    name: "Technical text",
    measurements: "14/20 at every width",
    variant: "Code",
    example: '{"table": "T-07"}',
    usage: "Use for code and technical identifiers.",
  },
];
