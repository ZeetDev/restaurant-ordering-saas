import { adminGuestMethodLabels, type AdminBillingSettings } from "../data/static/admin-records";
import { businessTypes } from "../data/static/business-locales";
import {
  customerFeaturedDishes,
  customerHomeFavouriteLimit,
  customerHomeFixture,
  customerHomeQuickServiceLimit,
} from "../data/static/customer-home";
import type { CustomerMenuData, MenuItem } from "../data/static/customer-menu";
import { guestServiceTemplates } from "../data/static/guest-services";
import type { GuestService } from "./guest-services";
import type { ManualSetup } from "./manual-setup-preview";
import { onboardingWhatsapp, type OnboardingBusinessDetails } from "./onboarding-business-details";
import { restaurantPhoneNumber } from "./restaurant-phone";
import type { RestaurantPreviewState } from "./restaurant-preview-model";

export type CustomerHomeHours = {
  open: boolean;
  label: string;
  detail: string;
  closingSoon: boolean;
};

export type CustomerHomeContact = {
  address?: string;
  phone?: string;
  phoneHref?: string;
  whatsapp?: string;
  whatsappHref?: string;
};

export type CustomerHomePayment = {
  methods: string[];
  taxNote?: string;
  serviceChargeNote?: string;
};

export type CustomerHomeAction = {
  id: "menu" | "service" | "orders" | "bill";
  label: string;
  description: string;
  href: string;
  icon: string;
  primary?: boolean;
  hidden?: boolean;
};

export type CustomerHomeModel = {
  name: string;
  welcome: string;
  businessTypeLabel?: string;
  tableLabel: string;
  tableService: boolean;
  logo?: string;
  currency: string;
  contact: CustomerHomeContact;
  hours?: CustomerHomeHours;
  helpMessage?: string;
  payment: CustomerHomePayment;
  services: GuestService[];
  quickServices: GuestService[];
  serviceEnabled: boolean;
  billRequestsEnabled: boolean;
  orderingEnabled: boolean;
  featured?: { item: MenuItem; image: string };
  favourites: MenuItem[];
  categories: { id: string; label: string; image?: string; imageAlt?: string; itemCount: number }[];
  howItWorks: readonly { title: string; description: string }[];
};

type ServiceDay = ManualSetup["service"]["days"][number];

export function formatCustomerClockTime(value: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return value;
  const hours = Number(value.slice(0, 2));
  const minutes = value.slice(3);
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? "AM" : "PM"}`;
}

function weekdayName(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone }).format(date);
}

function localClock(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const hour = parts.find((part) => part.type === "hour")?.value ?? "00";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "00";
  return `${hour}:${minute}`;
}

function minutesFromClock(value: string) {
  const [hours = 0, minutes = 0] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function customerOrderingHours(
  days: readonly ServiceDay[],
  timezone: string,
  now = new Date(),
): CustomerHomeHours | undefined {
  if (!days.length) return undefined;
  const zone = timezone || customerHomeFixture.timezone;
  const todayName = weekdayName(now, zone);
  const today = days.find((day) => day.day === todayName) ?? days[0];
  if (!today) return undefined;
  if (!today.open) {
    const next = [...days.slice(days.indexOf(today) + 1), ...days.slice(0, days.indexOf(today) + 1)].find(
      (day) => day.open,
    );
    return {
      open: false,
      label: "Closed",
      detail: next
        ? `Opens ${next.day} ${formatCustomerClockTime(next.from)}`
        : "Ordering is closed today",
      closingSoon: false,
    };
  }

  const current = minutesFromClock(localClock(now, zone));
  const opens = minutesFromClock(today.from);
  const closes = minutesFromClock(today.to);
  const overnight = closes <= opens;
  const open = overnight ? current >= opens || current < closes : current >= opens && current < closes;
  const closesToday = overnight && current >= opens ? "next day" : undefined;
  const minutesLeft = open
    ? overnight
      ? current >= opens
        ? 24 * 60 - current + closes
        : closes - current
      : closes - current
    : 0;
  const closingSoon = open && minutesLeft > 0 && minutesLeft <= 60;
  const hoursLabel = `${formatCustomerClockTime(today.from)}–${formatCustomerClockTime(today.to)}${
    overnight ? " (overnight)" : ""
  }`;

  if (!open) {
    if (!overnight && current < opens) {
      return {
        open: false,
        label: "Closed",
        detail: `Opens today ${formatCustomerClockTime(today.from)}`,
        closingSoon: false,
      };
    }
    return {
      open: false,
      label: "Closed",
      detail: `Today ${hoursLabel}`,
      closingSoon: false,
    };
  }

  return {
    open: true,
    label: closingSoon ? "Closing soon" : "Open now",
    detail: closesToday
      ? `Ordering until ${formatCustomerClockTime(today.to)} next day`
      : `Today ${hoursLabel}`,
    closingSoon,
  };
}

function phoneHref(phone: string, country: string) {
  const e164 = restaurantPhoneNumber(phone, country) ?? phone.replace(/[^\d+]/g, "");
  return e164 ? `tel:${e164}` : undefined;
}

function whatsappHref(phone: string, country: string) {
  const e164 = restaurantPhoneNumber(phone, country);
  const digits = (e164 ?? phone).replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : undefined;
}

function businessTypeLabel(value?: string) {
  return businessTypes.find((type) => type.value === value)?.label;
}

function paymentFromAdmin(billing?: AdminBillingSettings): CustomerHomePayment {
  if (!billing) return { methods: ["Pay after the meal"] };
  const methods = (Object.keys(adminGuestMethodLabels) as (keyof typeof adminGuestMethodLabels)[])
    .filter((key) => billing.guestMethods[key])
    .map((key) => adminGuestMethodLabels[key]);
  const taxRate = Number(billing.taxPercent);
  const serviceFee = Number(billing.serviceFee);
  return {
    methods: methods.length ? methods : ["Pay after the meal"],
    taxNote:
      Number.isFinite(taxRate) && taxRate > 0 ? `Tax ${taxRate}% added to the bill` : undefined,
    serviceChargeNote:
      Number.isFinite(serviceFee) && serviceFee > 0
        ? `${billing.chargeLabel || "Service charge"} ${
            billing.chargeMode === "percent" ? `${serviceFee}%` : `applies on the bill`
          }`
        : undefined,
  };
}

function paymentFromSetup(billing: ManualSetup["billing"], currency: string): CustomerHomePayment {
  const methods = [
    billing.counter ? "Pay at the counter" : "",
    billing.online ? "Online payment" : "",
  ].filter(Boolean);
  if (!methods.length) methods.push("Pay after the meal");
  const taxNote =
    billing.taxMode === "none"
      ? "No tax on this bill"
      : billing.taxMode === "included"
        ? `${billing.taxName || "Tax"} included in menu prices`
        : billing.taxMode === "added" && billing.taxRate
          ? `${billing.taxName || "Tax"} ${billing.taxRate}% added to the bill`
          : undefined;
  const charge = Number(billing.serviceCharge);
  return {
    methods,
    taxNote,
    serviceChargeNote:
      Number.isFinite(charge) && charge > 0
        ? `Service charge ${charge.toFixed(currency === "INR" ? 0 : 2)} ${currency} once per bill`
        : undefined,
  };
}

function featuredDish(items: MenuItem[]) {
  const available = items.filter((item) => item.available && item.visible !== false && item.image);
  const preferred =
    customerFeaturedDishes.map(({ id }) => available.find((item) => item.id === id)).find(Boolean) ??
    available[0];
  if (!preferred) return undefined;
  const fixtureArt = customerFeaturedDishes.find(({ id }) => id === preferred.id)?.image;
  return { item: preferred, image: fixtureArt || preferred.image };
}

function favouriteDishes(items: MenuItem[]) {
  const available = items.filter((item) => item.available && item.visible !== false);
  const tagged = available.filter(
    (item) =>
      item.categoryIds.includes("popular") ||
      !!item.customerLabel ||
      item.tags.some((tag) => /favourite|favorite|popular|house/i.test(tag)),
  );
  const source = tagged.length ? tagged : available.filter((item) => !!item.image);
  return source.slice(0, customerHomeFavouriteLimit);
}

function guestServicesForHome(
  setup: ManualSetup | undefined,
  serviceRequestsEnabled: boolean,
): { enabled: boolean; services: GuestService[] } {
  if (!serviceRequestsEnabled) return { enabled: false, services: [] };
  if (setup && setup.tableService === false) return { enabled: false, services: [] };
  const catalog = setup?.guestServices;
  if (catalog?.services.length) {
    return {
      enabled: catalog.enabled && catalog.services.length > 0,
      services: catalog.services,
    };
  }
  return {
    enabled: true,
    services: [...guestServiceTemplates],
  };
}

export function buildCustomerHomeModel({
  menu,
  preview,
}: {
  menu: CustomerMenuData;
  preview: RestaurantPreviewState;
}): CustomerHomeModel {
  const details = preview.localOnboarding?.details as OnboardingBusinessDetails | undefined;
  const setup = preview.localOnboarding?.setup as ManualSetup | undefined;
  const profile = preview.adminSetupDrafts.profile.value;
  const rules = preview.adminSetupDrafts.rules.value;
  const country = details?.country || customerHomeFixture.country;
  const currency = details?.currency || customerHomeFixture.currency;
  const phone = details?.phone?.trim() || profile.phone.trim() || undefined;
  const whatsappNumber =
    details && onboardingWhatsapp(details).trim()
      ? onboardingWhatsapp(details).trim()
      : customerHomeFixture.primaryIsWhatsapp
        ? phone || customerHomeFixture.whatsapp
        : customerHomeFixture.whatsapp;
  const rawAddress = details?.address?.trim() || profile.address.trim() || "";
  const address =
    rawAddress && !/^sample address/i.test(rawAddress)
      ? rawAddress
      : menu.restaurant.descriptor?.trim() || undefined;
  const logo =
    details?.branding?.iconLogo?.image ||
    details?.branding?.fullLogo?.image ||
    menu.restaurant.logo ||
    profile.logo ||
    undefined;
  const hoursSource = setup?.service.days ?? customerHomeFixture.hours;
  const timezone = setup?.service.timezone || customerHomeFixture.timezone;
  const hoursNow = setup?.service.days
    ? new Date()
    : new Date(customerHomeFixture.hoursNow);
  const { enabled: serviceEnabled, services } = guestServicesForHome(setup, rules.serviceRequests);
  const payment = setup
    ? paymentFromSetup(setup.billing, currency)
    : paymentFromAdmin(preview.billingDraft.settings);

  return {
    name: details?.name?.trim() || menu.restaurant.name || profile.name,
    welcome:
      menu.restaurant.welcome?.trim() ||
      profile.welcome.trim() ||
      "Welcome. Order at your own pace.",
    businessTypeLabel: businessTypeLabel(details?.businessType || customerHomeFixture.businessType),
    tableLabel:
      setup && setup.tableService === false ? "Counter service" : menu.restaurant.tableLabel,
    tableService: setup?.tableService !== false,
    logo,
    currency,
    contact: {
      address: address && !/^sample address/i.test(address) ? address : address,
      phone,
      phoneHref: phone ? phoneHref(phone, country) : undefined,
      whatsapp: whatsappNumber,
      whatsappHref: whatsappNumber ? whatsappHref(whatsappNumber, country) : undefined,
    },
    hours: customerOrderingHours(hoursSource, timezone, hoursNow),
    helpMessage: rules.message.trim() || undefined,
    payment,
    services,
    quickServices: services.slice(0, customerHomeQuickServiceLimit),
    serviceEnabled,
    billRequestsEnabled: rules.billRequests,
    orderingEnabled: rules.customerOrdering,
    featured: featuredDish(menu.items),
    favourites: favouriteDishes(menu.items),
    categories: menu.categories
      .filter(
        (category) =>
          category.id !== "popular" &&
          menu.items.some(
            (item) =>
              item.visible !== false &&
              item.available &&
              item.categoryIds.includes(category.id),
          ),
      )
      .map(({ id, label }) => {
        const inCategory = menu.items.filter(
          (item) =>
            item.visible !== false &&
            item.available &&
            item.categoryIds.includes(id),
        );
        const cover = inCategory.find((item) => item.image);
        return {
          id,
          label,
          itemCount: inCategory.length,
          image: cover?.image,
          imageAlt: cover?.imageAlt,
        };
      }),
    howItWorks: customerHomeFixture.howItWorks,
  };
}

export function customerHomeActions(
  restaurantSlug: string,
  home: Pick<CustomerHomeModel, "serviceEnabled" | "billRequestsEnabled" | "orderingEnabled">,
): CustomerHomeAction[] {
  const base = `/r/${restaurantSlug}`;
  const actions: CustomerHomeAction[] = [
    {
      id: "menu",
      label: "Browse menu",
      description: "Food and drinks",
      href: `${base}/menu`,
      icon: "menu_book",
      primary: true,
      hidden: !home.orderingEnabled,
    },
    {
      id: "service",
      label: "Table service",
      description: "Ask for help",
      href: `${base}/request-service`,
      icon: "room_service",
      hidden: !home.serviceEnabled,
    },
    {
      id: "orders",
      label: "Your orders",
      description: "Track kitchen progress",
      href: `${base}/orders`,
      icon: "assignment",
    },
    {
      id: "bill",
      label: "Table bill",
      description: home.billRequestsEnabled ? "Review and request" : "Review accepted orders",
      href: `${base}/bill`,
      icon: "receipt_long",
    },
  ];
  return actions.filter((action) => !action.hidden);
}
