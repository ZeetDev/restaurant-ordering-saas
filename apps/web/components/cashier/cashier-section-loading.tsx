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
      <Skeleton></Skeleton>
      <div className={settings ? "grid gap-6 xl:grid-cols-2" : "space-y-4"}>
        {settings ? (
          <>
            <Skeleton></Skeleton>
            <Skeleton></Skeleton>
          </>
        ) : (
          <>
            <Skeleton></Skeleton>
            {[1, 2, 3].map((id) => (
              <Skeleton key={id}></Skeleton>
            ))}
          </>
        )}
      </div>
      <span className="sr-only">{title}</span>
    </div>
  );
}
