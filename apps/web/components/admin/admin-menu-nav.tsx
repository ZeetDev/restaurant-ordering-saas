import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

export function AdminMenuNav({
  active,
}: {
  active: "items" | "categories" | "options" | "import";
}) {
  return (
    <nav aria-label="Menu management sections" className="flex min-w-0 flex-wrap gap-2">
      {[
        { id: "items", href: "/admin/menu", label: "Menu items" },
        { id: "categories", href: "/admin/menu/categories", label: "Categories" },
        { id: "options", href: "/admin/menu/options", label: "Options & add-ons" },
        { id: "import", href: "/admin/menu/import", label: "Import menu" },
      ].map((page) => (
        <Link
          key={page.id}
          href={page.href}
          aria-current={active === page.id ? "page" : undefined}
          className={`inline-flex min-h-12 items-center rounded-control px-5 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring ${active === page.id ? "bg-secondary-container text-on-secondary-container" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
        >
          {page.label}
        </Link>
      ))}
    </nav>
  );
}
