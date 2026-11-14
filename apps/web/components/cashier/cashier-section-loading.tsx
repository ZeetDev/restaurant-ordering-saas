import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

export function CashierSectionLoading({
  title,
  settings = false,
}: {
  title: string;
  settings?: boolean;
}) {
  return (
    <div role="status" aria-label={title} className="space-y-6 p-5 sm:p-6 lg:p-8">
      <Skeleton className="h-20 rounded-inset" />
      <div className={settings ? "grid gap-6 xl:grid-cols-2" : "space-y-4"}>
        {settings ? (
          <>
            <Skeleton className="h-96 rounded-card" />
            <Skeleton className="h-96 rounded-card" />
          </>
        ) : (
          <>
            <Skeleton className="h-32 rounded-card" />
            {[1, 2, 3].map((id) => (
              <Skeleton key={id} className="h-36 rounded-card" />
            ))}
          </>
        )}
      </div>
      <span className="sr-only">{title}</span>
    </div>
  );
}
