import { emptyManualSetup } from "./manual-setup";

/** Use current available menu records for the feature and reuse the local cutouts. */
export const customerFeaturedDishes = [
  { id: "paneer-tikka", image: "/images/home/paneer-tikka-illustrated.png" },
  { id: "butter-chicken", image: "/images/home/butter-chicken-illustrated.png" },
  { id: "gulab-jamun", image: "/images/home/gulab-jamun-illustrated.png" },
] as const;

/** Design-preview fallbacks when a restaurant has not finished local onboarding. */
export const customerHomeFixture = {
  businessType: "restaurant",
  country: "IN",
  currency: "INR",
  whatsapp: "+91 98765 43210",
  primaryIsWhatsapp: true,
  hours: emptyManualSetup.service.days,
  /** Stable lunchtime sample so the fixture home stays open during demos. */
  hoursNow: "2026-12-07T12:24:00+05:30",
  timezone: "Asia/Kolkata",
  howItWorks: [
    { title: "Choose dishes", description: "Browse the menu and add what you want." },
    { title: "Send your order", description: "Review the cart, then send it to the kitchen." },
    {
      title: "Ask for help or the bill",
      description: "Request service anytime, then settle when ready.",
    },
  ],
} as const;

export const customerHomeQuickServiceLimit = 4;
export const customerHomeFavouriteLimit = 6;
