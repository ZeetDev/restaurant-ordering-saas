import { Skeleton } from "@workspace/ui/components/skeleton";

export default function ServiceLoading() {
  return (
    <main
      className="mx-auto grid max-w-400 gap-6 p-5 sm:p-8"
      role="status"
      aria-label="Loading service workspace"
    >
      <Skeleton className="h-20" />
      <Skeleton className="h-12" />
      <Skeleton className="h-96" />
    </main>
  );
}
