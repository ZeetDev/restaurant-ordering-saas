import Link from "next/link";

const items = [
  { id: "m3e", label: "Material 3 Expressive", href: "/design-system/m3e" },
  { id: "foundations", label: "Foundations", href: "/design-system/foundations" },
  { id: "typography", label: "Typography", href: "/design-system/typography" },
  { id: "colors", label: "Colors", href: "/design-system/colors" },
  { id: "buttons", label: "Buttons", href: "/design-system/buttons" },
  { id: "badges", label: "Badges", href: "/design-system/badges" },
  { id: "tabs", label: "Tabs", href: "/design-system/tabs" },
  { id: "accordion", label: "Accordion", href: "/design-system/accordion" },
  { id: "quantity-control", label: "Quantity control", href: "/design-system/quantity-control" },
] as const;

export function DesignSystemNav({ current }: { current: (typeof items)[number]["id"] }) {
  return (
    <nav
      aria-label="Design system"
      className="mt-8 scrollbar-thin overflow-x-auto border-b border-border"
    >
      <ul className="flex min-w-max gap-6 sm:gap-7">
        {items.map((item) => {
          const active = item.id === current;

          return (
            <li key={item.id}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="relative block py-3 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring aria-[current=page]:text-foreground aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:-bottom-px aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-primary"
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
