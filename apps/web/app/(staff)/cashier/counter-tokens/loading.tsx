import { Skeleton } from "@workspace/ui/components/m3e/skeleton";
export default function LoadingCounterTokens() {
  return (
    <div className="space-y-6 p-5 sm:p-6 lg:p-8" aria-label="Loading counter tokens">
      <Skeleton className="h-12 w-full max-w-xl" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-96 w-full rounded-card" />
    </div>
  );
}
