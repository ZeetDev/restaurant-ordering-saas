import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

export default function LoadingCounterTokens() {
  return (
    <div className="space-y-6" aria-label="Loading counter tokens">
      <Skeleton></Skeleton>
      <Skeleton></Skeleton>
      <Skeleton></Skeleton>
    </div>
  );
}
