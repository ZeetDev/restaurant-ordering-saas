export const emptyOnboardingBusinessDetails = {
  country: "",
  currency: "",
  email: "",
  name: "",
  businessType: "",
  address: "",
  phone: "",
  additionalPhones: [] as { id: string; label: string; phone: string }[],
  whatsapp: "",
  primaryIsWhatsapp: true,
  ownerName: "",
  ownerEmail: "",
};

export const businessTypeIcons: Record<string, string> = {
  restaurant: "restaurant",
  cafe: "local_cafe",
  "street-food": "storefront",
  "food-truck": "local_shipping",
  bakery: "bakery_dining",
  bar: "local_bar",
  takeaway: "takeout_dining",
  other: "store",
};
