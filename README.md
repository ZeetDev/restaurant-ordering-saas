# Restaurant Ordering SaaS — Monorepo Guide

Live mode is the default. See [production integration status](docs/production-launch.md)
before deployment: real authentication and restaurant setup require Supabase
configuration and staging verification; restaurant operations and online UPI are
not enabled. For isolated design work, set `NEXT_PUBLIC_APP_MODE=preview` in
`apps/web/.env.local` and restart/rebuild. Use `pnpm test:preview` for fixture tests.

> Team guide for working with our Turborepo + pnpm + Next.js + shadcn/ui monorepo.
>
> This document is intentionally beginner-friendly. Read it once before making structural changes to the repository.

---

## 1. Why We Use a Monorepo

A **monorepo** means multiple applications and shared packages live inside one Git repository.

For this project, the main benefits are:

- Customer, admin, and kitchen experiences can stay in one Next.js application for the MVP.
- Shared UI components live in one place.
- TypeScript and ESLint configuration can be reused.
- Future apps, such as a staff mobile app, can reuse shared code without copying files.
- One `pnpm install` installs dependencies for the whole workspace.
- Turborepo can run development, build, lint, and other tasks across workspace packages.

A monorepo **does not mean all code should be mixed together**. Each app/package still has a clear responsibility.

---

## 2. Current Repository Structure

```text
restaurant-ordering-saas/
├── apps/
│   └── web/
│       ├── app/
│       │   ├── (admin)/
│       │   ├── (customer)/
│       │   ├── (kitchen)/
│       │   ├── favicon.ico
│       │   ├── layout.tsx
│       │   └── page.tsx
│       ├── components/
│       │   ├── .gitkeep
│       │   └── theme-provider.tsx
│       ├── hooks/
│       │   └── .gitkeep
│       ├── lib/
│       │   └── .gitkeep
│       ├── components.json
│       ├── eslint.config.js
│       ├── next-env.d.ts
│       ├── next.config.ts
│       ├── package.json
│       ├── postcss.config.mjs
│       └── tsconfig.json
│
├── packages/
│   ├── eslint-config/
│   ├── folder-tree/
│   ├── typescript-config/
│   └── ui/
│       ├── src/
│       │   ├── components/
│       │   ├── hooks/
│       │   ├── lib/
│       │   └── styles/
│       ├── components.json
│       ├── eslint.config.js
│       ├── package.json
│       ├── postcss.config.mjs
│       ├── tsconfig.json
│       └── tsconfig.lint.json
│
├── .eslintrc.js
├── .gitignore
├── .npmrc
├── .prettierignore
├── .prettierrc
├── AGENTS.md
├── CLAUDE.md
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── README.md
├── tsconfig.json
└── turbo.json
```

`packages/folder-tree` is our custom development utility. The rest is based on the generated monorepo structure.

---

# 3. The Most Important Rule

Before creating a file, ask:

> **Is this code specific to one app, or should multiple apps be able to reuse it?**

If it is specific to the web application, keep it in:

```text
apps/web/
```

If it is truly reusable across applications, put it in an appropriate package under:

```text
packages/
```

Do **not** move code into `packages/` only because it feels "cleaner."

Shared packages create an API between applications, so only share code that genuinely benefits from being shared.

---

# 4. `apps/web` — Main Next.js Application

For the MVP, this is our primary application.

It contains:

- Customer QR ordering
- Restaurant owner/admin dashboard
- Kitchen interface
- Authentication screens
- Web-specific components
- Web routes/layouts
- Server-side Next.js functionality where appropriate

```text
apps/web/
```

Think of `apps/web` as:

> **Everything needed to run our current web product.**

---

## 5. `apps/web/app` — Next.js Routes

```text
apps/web/app/
```

This is the Next.js App Router.

We currently use route groups:

```text
(admin)/
(customer)/
(kitchen)/
```

Parentheses are a Next.js **route group** feature.

For example:

```text
app/
└── (customer)/
    └── menu/
        └── page.tsx
```

creates a URL like:

```text
/menu
```

NOT:

```text
/customer/menu
```

The `(customer)` name helps organize code without appearing in the URL.

---

## 6. Route Group Responsibilities

### `(customer)`

Customer-facing experience after scanning a table QR.

Examples:

```text
(customer)/
├── menu/
├── cart/
├── order-sent/
├── table/
└── service-request/
```

Typical responsibilities:

- Browse menu
- Configure food items
- Cart
- Send an order request
- View current table visit
- Order more
- Request service
- Request bill

---

### `(admin)`

Restaurant owner/staff management experience.

Possible future routes:

```text
(admin)/
├── dashboard/
├── menu/
├── orders/
├── tables/
├── staff/
├── payments/
└── settings/
```

Typical responsibilities:

- Restaurant settings
- Menu management
- Table/QR management
- Order history
- Payment recording
- Staff management
- Basic reporting

---

### `(kitchen)`

Dedicated operational kitchen screen.

Possible structure:

```text
(kitchen)/
└── kitchen/
```

Typical responsibilities:

- New order queue
- Accept/reject
- Preparing
- Ready
- Served
- Order age
- Connection/recovery state

Keep the kitchen UI operational and simple. It should not become an analytics dashboard.

---

# 7. `apps/web/components`

```text
apps/web/components/
```

Use this folder for **components that belong specifically to the web application**.

Examples:

```text
components/
├── app-header.tsx
├── admin-sidebar.tsx
├── customer-cart-bar.tsx
├── kitchen-order-card.tsx
└── theme-provider.tsx
```

These components may use components from `packages/ui`.

Example concept:

```tsx
import { Button } from "@workspace/ui/components/button";

export function CustomerCartBar() {
  return <Button>View Cart</Button>;
}
```

> The exact workspace import prefix must match `packages/ui/package.json`. The generated shadcn monorepo commonly uses `@workspace/ui`.

---

# 8. `packages/ui` — Shared Design System

This is one of the most important folders in the monorepo.

```text
packages/ui/
```

It contains reusable design-system code.

Examples:

```text
packages/ui/src/
├── components/
│   ├── button.tsx
│   ├── dialog.tsx
│   ├── input.tsx
│   ├── sheet.tsx
│   └── card.tsx
├── hooks/
├── lib/
│   └── utils.ts
└── styles/
    └── globals.css
```

Use `packages/ui` for components that could reasonably be used by:

- Customer web
- Admin web
- Kitchen web
- Future staff/mobile application where technically compatible

Good candidates:

- Button
- Input
- Textarea
- Dialog
- Sheet
- Dropdown
- Badge
- Card
- Tooltip
- Form primitives
- Loading spinner
- Basic reusable design primitives

---

# 9. What NOT to Put in `packages/ui`

Do not put product/business components here simply because they are React components.

Bad examples for `packages/ui`:

```text
RestaurantMenuCard
KitchenOrderTicket
TableVisitBill
AdminOrderHistory
CustomerCart
PaymentStatusPanel
```

Those components understand our restaurant product.

They belong in the web app or a feature-specific location.

`packages/ui` should stay close to a **design system**, not become a storage folder for every component.

---

# 10. Component Decision Rule

Use this quick guide:

| Component                               | Location                                |
| --------------------------------------- | --------------------------------------- |
| Button                                  | `packages/ui`                           |
| Input                                   | `packages/ui`                           |
| Dialog                                  | `packages/ui`                           |
| Badge                                   | `packages/ui`                           |
| ThemeProvider                           | `apps/web/components`                   |
| AdminSidebar                            | `apps/web/components`                   |
| KitchenOrderCard                        | `apps/web/components` or feature folder |
| CustomerCart                            | web feature/component                   |
| MenuItemCard                            | web feature/component                   |
| TableBill                               | web feature/component                   |
| OrderStatusBadge primitive              | possibly `packages/ui` if generic       |
| Restaurant-aware order status component | web feature/component                   |

Simple rule:

> **Generic visual primitive → `packages/ui`**  
> **Restaurant/product-aware component → `apps/web`**

---

# 11. Adding shadcn/ui Components

Run shadcn commands from the repository root unless the CLI documentation says otherwise.

For this monorepo, use the web application as the shadcn context:

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

The monorepo configuration should place reusable shadcn components into the shared UI package when configured by the generated template.

Examples:

```bash
pnpm dlx shadcn@latest add dialog -c apps/web
pnpm dlx shadcn@latest add input -c apps/web
pnpm dlx shadcn@latest add sheet -c apps/web
pnpm dlx shadcn@latest add dropdown-menu -c apps/web
```

Before manually copying a shadcn component, use the CLI.

---

# 12. `apps/web/hooks`

```text
apps/web/hooks/
```

Use for **web-specific reusable React hooks**.

Examples:

```text
hooks/
├── use-cart.ts
├── use-online-status.ts
├── use-current-restaurant.ts
└── use-kitchen-sound.ts
```

Do not automatically put every hook into `packages/ui`.

If a hook is only meaningful for the Restaurant Ordering web app, keep it inside `apps/web`.

---

# 13. `packages/ui/src/hooks`

Use this only for hooks that belong to the shared UI/design system.

Examples:

```text
use-mobile
use-media-query
use-mounted
```

They should not depend on restaurant-specific business concepts.

---

# 14. `apps/web/lib`

```text
apps/web/lib/
```

Use for web-app infrastructure/helpers.

Possible examples:

```text
lib/
├── supabase/
│   ├── client.ts
│   ├── server.ts
│   └── middleware.ts
├── query-client.ts
├── env.ts
└── constants.ts
```

Avoid turning `lib/` into a random dumping ground.

If code belongs clearly to a feature, keep it with that feature instead.

---

# 15. Feature-Based Code

As the product grows, we should introduce feature folders inside the web application.

Recommended direction:

```text
apps/web/features/
├── auth/
├── menu/
├── cart/
├── orders/
├── table-visits/
├── service-requests/
└── payments/
```

A feature can contain:

```text
features/menu/
├── components/
├── hooks/
├── queries/
├── schemas/
├── types/
├── utils/
└── index.ts
```

Example:

```text
features/orders/
├── components/
│   ├── order-card.tsx
│   └── order-list.tsx
├── hooks/
│   └── use-orders.ts
├── queries/
│   └── orders.query.ts
├── schemas/
│   └── order.schema.ts
└── types/
    └── order.types.ts
```

We do not need to create all these folders in advance. Create them as features become real.

---

# 16. `packages/eslint-config`

```text
packages/eslint-config/
```

Shared ESLint rules live here.

Purpose:

- Same lint rules across workspace apps/packages
- Avoid duplicating ESLint configuration
- Central place to adjust coding standards

Normal feature development should rarely require changes here.

Change this package only when updating repository-wide lint rules.

---

# 17. `packages/typescript-config`

```text
packages/typescript-config/
```

Contains shared TypeScript configurations.

Examples:

```text
base.json
nextjs.json
react-library.json
```

Apps/packages extend these configs rather than repeating the same compiler settings.

This keeps TypeScript behavior consistent across the monorepo.

---

# 18. `packages/folder-tree`

```text
packages/folder-tree/
```

This is our custom developer utility.

It is not part of the restaurant product itself.

Keep development/tooling utilities clearly separated from product packages.

If it is only used to print the repository tree, do not import it into application runtime code.

---

# 19. Root `package.json`

The root `package.json` controls workspace-level scripts and development tooling.

Typical commands are run from the repository root:

```bash
pnpm dev
pnpm build
pnpm lint
```

Turborepo then runs the correct scripts in workspace packages.

Always check the current root `package.json` for the exact available scripts.

---

# 20. `pnpm-workspace.yaml`

This tells pnpm which directories belong to our workspace.

Conceptually it includes locations such as:

```text
apps/*
packages/*
```

Because of this, pnpm understands that `apps/web` and `packages/ui` are part of the same repository/workspace.

Do not create another separate `node_modules` workflow using npm or Yarn inside individual packages.

Use **pnpm consistently**.

---

# 21. `pnpm-lock.yaml`

This locks dependency versions for the entire monorepo.

Important rules:

- Commit `pnpm-lock.yaml` to Git.
- Do not delete it casually.
- Do not maintain separate lockfiles inside each package.
- When dependencies change, include the lockfile update in the same PR/commit.

---

# 22. `turbo.json`

```text
turbo.json
```

Turborepo uses this file to understand tasks such as:

- dev
- build
- lint
- type checking

Turbo can:

- Run tasks in the correct packages
- Respect package dependencies
- Cache outputs
- Avoid rebuilding unchanged work

Most developers do not need to modify `turbo.json` during normal feature development.

---

# 23. Installing Dependencies

This is one of the biggest differences from a normal single-project repository.

## Install all workspace dependencies

From repository root:

```bash
pnpm install
```

---

## Add a dependency only to the web app

Example:

```bash
pnpm --filter web add zustand
```

Dev dependency:

```bash
pnpm --filter web add -D sass
```

Use this for packages that are specifically needed by the web application.

Examples:

- TanStack Query
- Zustand
- React Hook Form
- Supabase client
- date-fns

---

## Add a dependency to the shared UI package

Use a path filter if you are unsure of the package name:

```bash
pnpm --filter ./packages/ui add some-package
```

Only do this when `packages/ui` itself needs the dependency.

---

## Add a repository-level development dependency

From root:

```bash
pnpm add -Dw some-package
```

`-w` means workspace root.

Use this for tooling that belongs to the whole repository.

Do **not** install application dependencies at the root just because it is convenient.

---

# 24. Never Mix Package Managers

Use:

```text
pnpm
```

Do not switch between:

```text
npm
yarn
pnpm
```

inside this repository.

Mixing package managers can create:

- Multiple lockfiles
- Broken workspace links
- Different dependency versions
- Confusing CI behavior

Our repository standard is **pnpm**.

---

# 25. How Workspace Packages Are Connected

A monorepo package can depend on another local package.

For example, `apps/web` can depend on `packages/ui`.

In `package.json`, pnpm may use:

```json
{
  "dependencies": {
    "@workspace/ui": "workspace:*"
  }
}
```

`workspace:*` means:

> Use the local package from this monorepo instead of downloading a published package.

That is how the web app can import shared components directly.

---

# 26. Importing Shared UI

A typical generated monorepo import may look like:

```tsx
import { Button } from "@workspace/ui/components/button";
```

Always confirm the actual package name from:

```text
packages/ui/package.json
```

Do not create deep relative imports such as:

```tsx
import { Button } from "../../../../packages/ui/src/components/button";
```

That defeats the purpose of workspace packages.

Use the package's public import path.

---

# 27. Styling Rules

Our frontend styling stack is:

- Tailwind CSS
- shadcn/ui
- Sass/SCSS when Tailwind is not the right tool

### Preferred order

1. Tailwind utilities
2. Shared design tokens / shadcn styles
3. Small component styles
4. SCSS only where it provides real value

Do not write SCSS for everything just because Sass is installed.

Tailwind remains the primary styling system.

---

# 28. Shared Global Styles

The generated monorepo keeps shared UI styling under:

```text
packages/ui/src/styles/
```

For example:

```text
globals.css
```

This is a good place for:

- Design tokens
- CSS variables
- Tailwind theme configuration exposed through CSS
- Shared base styles

Avoid creating competing global theme definitions in several apps.

---

# 29. Where SCSS Should Go

SCSS that is specific to the web application should stay in `apps/web`.

Possible future structure:

```text
apps/web/styles/
├── _variables.scss
├── _mixins.scss
└── restaurant.scss
```

Component-specific SCSS can also sit next to a component when appropriate.

Do not move web-specific SCSS into `packages/ui` unless it is genuinely part of the shared design system.

---

# 30. Server State vs Client State

This project has an important state-management rule.

## Server state

Examples:

- Menu from database
- Orders
- Table visit
- Payment status
- Restaurant settings
- Kitchen queue

Use server/database state and tools such as **TanStack Query** for fetching/caching/refetching.

The server/database remains authoritative.

---

## Client state

Examples:

- Customer cart before submission
- Open/closed sidebar
- Selected category
- Temporary filters
- Local UI preferences

Use local React state or **Zustand**.

Do not make Zustand the source of truth for submitted orders, payments, or kitchen state.

---

# 31. Forms and Validation

Our intended stack:

```text
React Hook Form
+
Zod
+
@hookform/resolvers
```

Use it for:

- Restaurant settings
- Menu items
- Add-ons/options
- Login forms
- Manual orders
- Staff management
- Customer configuration where a form abstraction is useful

Important:

> Client-side validation improves UX. It does not replace server-side validation.

Prices, availability, permissions, and order totals must still be validated on the server.

---

# 32. Environment Variables

Keep environment variables scoped to the app that uses them.

For Next.js, local environment variables normally belong in:

```text
apps/web/.env.local
```

Do not commit secrets.

Create/share safe variable names through something like:

```text
.env.example
```

Never expose server-only secrets through variables prefixed with:

```text
NEXT_PUBLIC_
```

`NEXT_PUBLIC_` values are visible in browser code.

---

# 33. Development Workflow

From repository root:

```bash
pnpm install
```

Then:

```bash
pnpm dev
```

Turborepo starts the appropriate development task(s).

For our current MVP, the important app is:

```text
apps/web
```

Open the URL printed by Next.js in the terminal.

---

# 34. Build

Before merging important work, make sure the repository builds:

```bash
pnpm build
```

This catches problems that development mode may not reveal.

---

# 35. Lint

Run:

```bash
pnpm lint
```

Fix lint errors before opening/merging a PR.

If the root package has additional scripts, use those as defined in `package.json`.

---

# 36. When to Run Commands From Root

Default rule:

> Run workspace commands from the repository root.

Examples:

```bash
pnpm install
pnpm dev
pnpm build
pnpm lint
pnpm --filter web add some-package
```

Do not constantly `cd` into packages and install dependencies manually unless there is a clear reason.

---

# 37. Suggested Product Code Organization

As implementation begins, our web app will likely evolve toward something like:

```text
apps/web/
├── app/
│   ├── (customer)/
│   ├── (admin)/
│   ├── (kitchen)/
│   └── api/
├── components/
├── features/
│   ├── auth/
│   ├── restaurants/
│   ├── menu/
│   ├── cart/
│   ├── orders/
│   ├── table-visits/
│   ├── service-requests/
│   └── payments/
├── hooks/
├── lib/
└── types/
```

Do not create folders just to make the tree look sophisticated.

Create them when real code needs them.

---

# 38. Future Shared Packages

We may later add packages such as:

```text
packages/
├── contracts/
├── domain/
├── utils/
└── config/
```

These are **future architecture options**, not folders we need to create immediately.

### `contracts`

Potential use:

- Shared Zod schemas
- API request/response types
- Shared status constants

### `domain`

Potential use:

- Framework-independent restaurant business rules
- Order state rules
- Permission rules
- Pricing calculations that genuinely need to be reused

### `utils`

Potential use:

- Truly generic utilities shared by multiple apps/packages

Avoid making one giant `utils` package containing unrelated functions.

---

# 39. Example: Where Should Menu Code Go?

Suppose we build the customer menu.

### Shared Button

```text
packages/ui/src/components/button.tsx
```

### Menu Item Card

```text
apps/web/features/menu/components/menu-item-card.tsx
```

### Customer Menu Page

```text
apps/web/app/(customer)/menu/page.tsx
```

### Menu Query

```text
apps/web/features/menu/queries/menu.query.ts
```

### Shared server/client validation contract later

Potentially:

```text
packages/contracts/
```

if multiple apps actually need it.

---

# 40. Example: Kitchen Feature

```text
apps/web/
├── app/
│   └── (kitchen)/
│       └── kitchen/
│           └── page.tsx
│
└── features/
    └── orders/
        ├── components/
        │   ├── kitchen-order-card.tsx
        │   └── kitchen-order-list.tsx
        ├── hooks/
        └── queries/
```

The generic `Button`, `Badge`, `Dialog`, etc. still come from:

```text
packages/ui
```

---

# 41. Example: Admin Feature

```text
app/(admin)/menu/page.tsx
```

The page should mostly compose feature components.

Example concept:

```text
Admin page
   ↓
Menu feature
   ↓
Shared UI components
```

Try not to place hundreds of lines of business logic directly inside `page.tsx`.

---

# 42. Data Flow Principle

For important restaurant actions:

```text
UI
 ↓
Feature logic
 ↓
Server/API
 ↓
Database
 ↓
Confirmed result
 ↓
UI update
```

Realtime notifications should improve responsiveness, but the saved database record remains the source of truth.

This matters especially for:

- Orders
- Payment status
- Table visits
- Kitchen state

---

# 43. Do Not Create Separate Apps Too Early

For the MVP, keep:

```text
Customer
Admin
Kitchen
```

inside:

```text
apps/web
```

Do **not** create:

```text
apps/customer-web
apps/admin-web
apps/kitchen-web
```

unless there is a real deployment/team/technical reason later.

One web app keeps the MVP easier to build and maintain.

---

# 44. Future Mobile App

If pilot feedback proves we need a staff mobile app, we may later add:

```text
apps/staff-mobile/
```

At that point, the monorepo becomes especially useful because the web and mobile apps can share appropriate packages.

We should share:

- Types
- Validation
- API contracts
- Business rules

We should **not force web UI components to work in React Native**.

---

# 45. Git Rules for Monorepo Work

One repository means one Git history.

A feature may change several workspace locations in one commit/PR.

Example:

```text
packages/ui
+
apps/web/features/menu
+
apps/web/app/(customer)/menu
```

That is normal.

Keep commits logically related instead of splitting them only because files belong to different packages.

---

# 46. Do Not Commit

Never commit:

```text
node_modules/
.next/
.env.local
Turbo cache/output folders
local secrets
```

Follow `.gitignore`.

---

# 47. Common Mistakes to Avoid

### Mistake 1: Putting everything in `packages/ui`

`packages/ui` is a design-system package, not the entire frontend.

### Mistake 2: Creating a package for every small concept

Packages have overhead. Keep code in `apps/web` until sharing provides real value.

### Mistake 3: Installing every dependency at repository root

Install dependencies where they are used.

### Mistake 4: Mixing npm and pnpm

Use pnpm only.

### Mistake 5: Deep relative imports into another workspace

Use workspace package imports.

### Mistake 6: Duplicating shadcn components in `apps/web`

If it is a shared UI primitive, keep one canonical version in `packages/ui`.

### Mistake 7: Treating Zustand as the database

Zustand is for temporary client state, not authoritative orders/payments.

### Mistake 8: Creating separate customer/admin/kitchen apps too early

Keep the MVP in one Next.js application.

---

# 48. Quick "Where Does This File Go?" Checklist

Ask these questions in order:

### 1. Is it a route/page/layout?

```text
apps/web/app/
```

### 2. Is it a generic shared UI primitive?

```text
packages/ui/
```

### 3. Is it specific to our restaurant web product?

```text
apps/web/components/
```

or preferably its feature:

```text
apps/web/features/<feature>/
```

### 4. Is it a web-specific hook?

```text
apps/web/hooks/
```

or inside its feature.

### 5. Is it web infrastructure/config/helper code?

```text
apps/web/lib/
```

### 6. Is it truly reusable by multiple apps?

Consider a package under:

```text
packages/
```

Do not create the package until that reuse is real.

---

# 49. New Developer Setup

A teammate cloning the repository should generally do:

```bash
git clone <repository-url>
cd restaurant-ordering-saas
pnpm install
pnpm dev
```

If environment variables are required:

1. Copy values/names from the team's documented `.env.example`.
2. Create `apps/web/.env.local`.
3. Never commit secrets.

Then verify the web app loads correctly.

---

# 50. Typical Daily Workflow

Start work:

```bash
git pull
pnpm install
pnpm dev
```

`pnpm install` is especially useful after pulling dependency changes.

Before pushing:

```bash
pnpm lint
pnpm build
```

Then commit and push normally.

---

# 51. Dependency Ownership Examples

| Dependency                  | Recommended location                                            |
| --------------------------- | --------------------------------------------------------------- |
| `@tanstack/react-query`     | `apps/web`                                                      |
| `zustand`                   | `apps/web`                                                      |
| `react-hook-form`           | `apps/web`                                                      |
| `zod`                       | web initially; shared contract package later if needed          |
| `@supabase/supabase-js`     | `apps/web` / backend-related package when architecture requires |
| `date-fns`                  | wherever actually used                                          |
| shadcn component dependency | usually `packages/ui`                                           |
| UI-only primitive library   | `packages/ui` if used by shared components                      |
| Sass                        | `apps/web` when used by web styles                              |

---

# 52. Naming Conventions

Recommended:

### Files

```text
kebab-case.ts
kebab-case.tsx
```

Examples:

```text
menu-item-card.tsx
use-online-status.ts
order.schema.ts
```

### React Components

```text
PascalCase
```

Example:

```tsx
function MenuItemCard() {}
```

### Hooks

Start with:

```text
use
```

Example:

```text
useCart
useOrders
```

### Route folders

Use clear lowercase names:

```text
menu/
orders/
settings/
```

---

# 53. Barrels (`index.ts`) — Use Carefully

Feature-level `index.ts` files can provide clean public exports.

Example:

```text
features/menu/index.ts
```

But avoid creating `index.ts` files everywhere automatically.

Too many barrels can:

- Hide where code comes from
- Create circular dependencies
- Make debugging harder

Use them when they create a clear feature boundary.

---

# 54. Keep Dependency Direction Clean

Preferred direction:

```text
apps/web
   ↓
packages/ui
```

The shared UI package should **not import code from `apps/web`**.

Bad:

```text
packages/ui -> apps/web
```

Shared packages must remain independent of consuming applications.

Future packages should follow similar dependency discipline.

---

# 55. Product Architecture Reminder

Our MVP intentionally uses:

```text
One repository
One main Next.js web app
Shared UI package
Shared configuration packages
Supabase/backend services
```

We are intentionally avoiding unnecessary early complexity such as:

- Micro-frontends
- Separate repositories for frontend/backend
- Multiple web apps for each role
- Microservices
- Over-sharing every piece of code

The goal is a reliable product that a small team can understand and maintain.

---

# 56. Team Rule of Thumb

When unsure where something belongs:

> **Keep it close to where it is used first. Extract it into a shared package only when real reuse appears.**

This keeps our monorepo simple instead of turning it into an architecture exercise.

---

# 57. Quick Reference

### Run project

```bash
pnpm dev
```

### Install all dependencies

```bash
pnpm install
```

### Add package to web

```bash
pnpm --filter web add <package>
```

### Add dev dependency to web

```bash
pnpm --filter web add -D <package>
```

### Add dependency to shared UI

```bash
pnpm --filter ./packages/ui add <package>
```

### Add root dev dependency

```bash
pnpm add -Dw <package>
```

### Add shadcn component

```bash
pnpm dlx shadcn@latest add <component> -c apps/web
```

### Build

```bash
pnpm build
```

### Lint

```bash
pnpm lint
```

---

# 58. Final Mental Model

Think of the repository like this:

```text
restaurant-ordering-saas
│
├── apps/
│   └── web/
│       └── OUR ACTUAL PRODUCT
│
├── packages/
│   ├── ui/
│   │   └── SHARED DESIGN SYSTEM
│   ├── eslint-config/
│   │   └── SHARED LINT RULES
│   ├── typescript-config/
│   │   └── SHARED TS RULES
│   └── folder-tree/
│       └── DEVELOPMENT UTILITY
│
├── pnpm-workspace.yaml
│   └── DEFINES WORKSPACE MEMBERS
│
└── turbo.json
    └── ORCHESTRATES WORKSPACE TASKS
```

If the whole team remembers that mental model, working in the monorepo becomes much easier.

---

## Project-Specific Guiding Principle

Keep the architecture boring and understandable.

We want:

- Fast customer ordering
- Clear admin/kitchen workflows
- Reliable saved orders
- Easy maintenance
- Shared code only where sharing actually helps
- A repository new teammates can understand quickly

**Build the product first. Let the monorepo support us instead of becoming the product.**
