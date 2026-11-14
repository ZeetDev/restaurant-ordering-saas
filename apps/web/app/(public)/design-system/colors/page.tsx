import { pageMetadata } from "@/lib/page-metadata";

import { DesignSystemNav } from "@/components/design-system-nav";
import { ThemeCustomizer } from "@/components/theme/theme-customizer";

const colorGroups = [
  {
    name: "Foundation",
    description: "Brand, typography, and application surfaces.",
    colors: [
      ["Primary", "restaurant.color.primary", "Theme value", "--restaurant-color-primary"],
      ["Hover", "restaurant.color.hover", "Theme value", "--restaurant-color-hover"],
      ["Soft", "restaurant.color.soft", "Theme value", "--restaurant-color-soft"],
      ["Accent", "restaurant.color.accent", "#111310", "--restaurant-color-accent"],
      [
        "Accent soft",
        "restaurant.color.accentSoft",
        "warm neutral",
        "--restaurant-color-accent-soft",
      ],
      ["Text", "restaurant.color.text", "#171A16", "--restaurant-color-text"],
      ["Secondary", "restaurant.color.secondary", "AA text", "--restaurant-color-secondary"],
      ["Background", "restaurant.color.bg", "#F3F4F0", "--restaurant-color-bg"],
      ["Surface", "restaurant.color.surface", "tinted white", "--restaurant-color-surface"],
      ["Border", "restaurant.color.border", "#E3E6DF", "--restaurant-color-border"],
    ],
  },
  {
    name: "Feedback",
    description: "Operational states for orders, payments, and service alerts.",
    colors: [
      ["Success", "restaurant.color.success", "#3E8A57", "--restaurant-color-success"],
      ["Success ink", "restaurant.color.successInk", "#2E7044", "--restaurant-color-success-ink"],
      [
        "Success soft",
        "restaurant.color.successSoft",
        "#E8F3EA",
        "--restaurant-color-success-soft",
      ],
      ["Warning", "restaurant.color.warning", "#D9A126", "--restaurant-color-warning"],
      ["Warning ink", "restaurant.color.warningInk", "#855F12", "--restaurant-color-warning-ink"],
      [
        "Warning soft",
        "restaurant.color.warningSoft",
        "#FBF3DD",
        "--restaurant-color-warning-soft",
      ],
      ["Error", "restaurant.color.error", "#C95349", "--restaurant-color-error"],
      ["Error ink", "restaurant.color.errorInk", "#983C35", "--restaurant-color-error-ink"],
      ["Error soft", "restaurant.color.errorSoft", "#FAE9E7", "--restaurant-color-error-soft"],
      ["Info", "restaurant.color.info", "#62786A", "--restaurant-color-info"],
      ["Info soft", "restaurant.color.infoSoft", "pale blue", "--restaurant-color-info-soft"],
      ["Coral ink", "restaurant.color.coralInk", "warm red", "--restaurant-color-coral-ink"],
    ],
  },
] as const;

export const metadata = pageMetadata("Colors", "Design system");

export default function ColorsPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <header className="grid gap-8 border-b border-border pb-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
              Color system
            </h1>
            <p className="mt-4 max-w-2xl text-base/7 text-muted-foreground sm:text-lg">
              The complete restaurant palette for calm customer experiences and clear operational
              states.
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm tabular-nums">
            <dt className="text-muted-foreground">Source</dt>
            <dd className="font-medium">Material 3 Expressive</dd>
            <dt className="text-muted-foreground">Token set</dt>
            <dd className="font-medium">M3E + operational roles</dd>
            <dt className="text-muted-foreground">Colors</dt>
            <dd className="font-medium">22</dd>
          </dl>
        </header>

        <DesignSystemNav current="colors" />

        <ThemeCustomizer />

        <div className="mt-14 space-y-16">
          {colorGroups.map((group) => (
            <section key={group.name} aria-labelledby={`${group.name.toLowerCase()}-colors`}>
              <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <h2
                  id={`${group.name.toLowerCase()}-colors`}
                  className="text-2xl font-semibold tracking-[-0.02em]"
                >
                  {group.name}
                </h2>
                <p className="max-w-xl text-sm/6 text-muted-foreground sm:text-right">
                  {group.description}
                </p>
              </div>

              <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {group.colors.map(([label, token, _reference, variable]) => (
                  <li key={token}>
                    <div
                      className="h-32 rounded-2xl border border-black/5 shadow-[0_10px_28px_rgba(17,19,16,0.07)]"
                      style={{ backgroundColor: `var(${variable})` }}
                    />
                    <div className="mt-4 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="font-semibold">{label}</h3>
                        <p className="mt-1 truncate text-sm text-muted-foreground">{token}</p>
                      </div>
                      <code className="shrink-0 rounded-md bg-muted px-2 py-1 font-mono text-xs text-foreground">
                        {variable.replace("--restaurant-color-", "")}
                      </code>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <footer className="mt-20 border-t border-border pt-6 text-sm text-muted-foreground">
          Brand presets generate complete light and dark Material color schemes from a seed.
          Operational success and warning remain separate from brand selection.
        </footer>
      </div>
    </main>
  );
}
