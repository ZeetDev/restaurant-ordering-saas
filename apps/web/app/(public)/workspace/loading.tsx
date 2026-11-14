import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
export default function Loading() {
  return (
    <main
      className="mx-auto grid max-w-6xl gap-5 p-5"
      role="status"
      aria-label="Loading your workspace"
    >
      <Skeleton className="h-20" />
      <Skeleton className="h-96" />
    </main>
  );
}
