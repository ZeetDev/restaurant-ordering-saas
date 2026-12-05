import { z } from "zod";

import { getNestSessionAccess } from "@/lib/auth/nest-session";
import {
  expectNestStatus,
  NestAuthError,
  nestBusinessRequest,
  type NestUser,
  readNestJson,
} from "@/lib/auth/nest-transport";
import { parseBusinessPrice } from "@/lib/business-money";
import { businessSetupDraftSchema, type BusinessSetupSnapshot } from "@/lib/business-setup";

import { emptyBusinessMenuDetails, emptyBusinessProfile } from "@/data/static/business-setup";

const business = z.object({
  id: z.uuid(),
  name: z.string(),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
});
const nullableText = z.string().nullable();
const setupSchema = z.object({
  businessId: z.uuid(),
  currentStep: z.enum([
    "RESTAURANT",
    "CONTACT",
    "MENU",
    "TABLES",
    "SERVICES",
    "SERVICE",
    "BILLING",
    "TEAM",
    "TEST",
    "REVIEW",
  ]),
  revision: z.number().int().nonnegative(),
  status: z.enum(["DRAFT", "COMPLETED"]),
  completedAt: nullableText,
  profile: z.object({
    name: z.string(),
    outletName: nullableText,
    country: nullableText,
    currency: z.string(),
    businessType: nullableText,
    ownerName: nullableText,
    email: nullableText,
    phone: nullableText,
    address: nullableText,
  }),
  draft: z.unknown(),
});
export type NestSetup = z.infer<typeof setupSchema>;
type Access = NonNullable<Awaited<ReturnType<typeof getNestSessionAccess>>>;
type BusinessContext = Access & {
  business: z.infer<typeof business> | null;
  setup: NestSetup | null;
};

type BusinessOptions = Parameters<typeof nestBusinessRequest>[1];
export async function businessApi<T>(
  access: string,
  path: string,
  schema: z.ZodType<T>,
  options?: Omit<BusinessOptions, "bearer">,
) {
  const response = await nestBusinessRequest(path, { ...options, bearer: access });
  await expectNestStatus(response, 200);
  return readNestJson(response, schema);
}

export function getNestSetup(access: string, id: string) {
  return businessApi(access, "/businesses/" + id + "/onboarding", setupSchema);
}

export async function getNestBusinessContext(rotate = false): Promise<BusinessContext | null> {
  const session = await getNestSessionAccess(rotate);
  if (!session) return null;
  const { access } = session;
  const { setup } = await businessApi(
    access,
    "/business-onboarding/current",
    z.object({ setup: setupSchema.nullable() }),
  );
  if (setup)
    return {
      ...session,
      setup,
      business: { id: setup.businessId, name: setup.profile.name, status: "ACTIVE" },
    };
  const businesses = await businessApi(access, "/businesses", z.array(business));
  const selected = businesses.find((entry) => entry.status === "ACTIVE") ?? null;
  if (!selected) return { ...session, setup: null, business: null };
  try {
    return { ...session, setup: await getNestSetup(access, selected.id), business: selected };
  } catch (error) {
    // A membership can exist without Restaurant Admin access or an onboarding record.
    if (!(error instanceof NestAuthError) || ![403, 404].includes(error.status)) throw error;
    return { ...session, setup: null, business: selected };
  }
}

export function nestPostSignInPath(context: BusinessContext) {
  return !context.business || context.setup?.status === "DRAFT" ? "/onboarding" : "/admin";
}

const categories = z.array(z.object({ id: z.uuid(), name: z.string() }));
const tables = z.array(
  z.object({ id: z.uuid(), number: z.number().int(), seats: z.number().int() }),
);
const catalog = z.object({
  total: z.number().int().nonnegative(),
  rows: z.array(
    z.object({
      item: z
        .object({
          id: z.uuid(),
          categoryId: z.uuid(),
          name: z.string(),
          price: z.string().regex(/^\d+(?:\.\d{1,3})?$/),
          shortDescription: z.string(),
          fullDescription: z.string(),
          customerLabel: z.string(),
          dietaryLabel: z.enum(["Vegetarian", "Non-vegetarian"]).nullable(),
          spiceLabel: z.enum(["Mild", "Medium", "Hot"]).nullable(),
          available: z.boolean(),
          effectiveVisibility: z.boolean(),
          allowInstructions: z.boolean(),
        })
        .nullable(),
    }),
  ),
});

export async function getNestSetupSnapshot(
  context: BusinessContext,
): Promise<BusinessSetupSnapshot> {
  const { access, setup, user } = context;
  if (!setup)
    return {
      id: "new",
      version: 0,
      profile: {
        ...emptyBusinessProfile,
        ownerName: user.name.slice(0, 80),
        email: user.email.length <= 120 ? user.email : "",
      },
      menu: [],
      tables: [],
      step: "restaurant",
      completed: false,
      draft: {},
    };
  const base = "/businesses/" + setup.businessId;
  const [allTables, allCategories, firstPage] = await Promise.all([
    businessApi(access, base + "/tables", tables),
    businessApi(access, base + "/menu/categories?limit=100", categories),
    businessApi(access, base + "/menu/catalog?limit=100", catalog),
  ]);
  const menuRows = [...firstPage.rows];
  for (let offset = menuRows.length; offset < firstPage.total;) {
    const page = await businessApi(
      access,
      base + "/menu/catalog?limit=100&offset=" + offset,
      catalog,
    );
    if (!page.rows.length) break;
    menuRows.push(...page.rows);
    offset += page.rows.length;
  }
  const names = new Map(allCategories.map((entry) => [entry.id, entry.name]));
  const profile = setup.profile;
  const draft = businessSetupDraftSchema.safeParse(setup.draft);
  return {
    id: setup.businessId,
    version: setup.revision,
    profile: {
      country: profile.country ?? "",
      currency: profile.currency,
      businessType: profile.businessType ?? "",
      name: profile.name,
      outlet: profile.outletName ?? "",
      ownerName: profile.ownerName ?? user.name.slice(0, 80),
      email: profile.email ?? (user.email.length <= 120 ? user.email : ""),
      phone: profile.phone ?? "",
      address: profile.address ?? "",
    },
    menu: [
      ...new Map(menuRows.flatMap(({ item }) => (item ? [[item.id, item] as const] : []))).values(),
    ].map((item) => ({
      id: item.id,
      name: item.name,
      category: names.get(item.categoryId) ?? "Category",
      price: Number(item.price),
      details: {
        ...emptyBusinessMenuDetails,
        shortDescription: item.shortDescription,
        fullDescription: item.fullDescription,
        customerLabel: item.customerLabel,
        dietaryLabel: item.dietaryLabel ?? "Not specified",
        spiceLabel: item.spiceLabel ?? "Not specified",
        available: item.available,
        visible: item.effectiveVisibility,
        allowInstructions: item.allowInstructions,
      },
    })),
    tables: allTables,
    step:
      setup.currentStep === "RESTAURANT" || setup.currentStep === "CONTACT"
        ? "restaurant"
        : setup.currentStep === "MENU"
          ? "menu"
          : setup.currentStep === "TABLES"
            ? "tables"
            : "review",
    completed: setup.status === "COMPLETED",
    draft: draft.success ? draft.data : {},
  };
}

export function nestDashboardModel(
  snapshot: BusinessSetupSnapshot,
  user: NestUser,
  setup: NestSetup,
) {
  return {
    restaurant: {
      ...snapshot.profile,
      id: snapshot.id,
      onboardingStep: snapshot.step,
      setupDraft: snapshot.draft,
      version: snapshot.version,
      setupCompletedAt: setup.completedAt,
      orderingEnabled: false as const,
    },
    member: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: "owner" as const,
      responsibilities: [],
      active: true,
    },
    menu: snapshot.menu.map((item) => ({
      ...item,
      priceMinor: parseBusinessPrice(String(item.price), snapshot.profile.currency) ?? 0,
    })),
    tables: snapshot.tables,
    team: [],
  };
}

export function startNestSetup(access: string, setupId: string, body: object) {
  return businessApi(access, "/business-onboarding/" + setupId, setupSchema, {
    method: "PUT",
    body,
  });
}

export function writeNestProgress(
  access: string,
  setup: NestSetup,
  currentStep: NestSetup["currentStep"],
  draft: object,
) {
  return businessApi(access, "/businesses/" + setup.businessId + "/onboarding", setupSchema, {
    method: "PATCH",
    body: { currentStep, expectedRevision: setup.revision, draft },
  });
}

export function finishNestSetup(access: string, id: string) {
  return businessApi(access, "/businesses/" + id + "/onboarding/finalize", setupSchema, {
    method: "POST",
  });
}

export async function saveNestProfile(access: string, id: string, body: object) {
  await expectNestStatus(
    await nestBusinessRequest("/businesses/" + id + "/profile", {
      bearer: access,
      method: "PATCH",
      body,
    }),
    200,
  );
}

export async function saveNestTables(
  access: string,
  id: string,
  rows: { number: number; seats: number }[],
) {
  return businessApi(access, "/businesses/" + id + "/tables", tables, {
    method: "PUT",
    body: { tables: rows },
  });
}
