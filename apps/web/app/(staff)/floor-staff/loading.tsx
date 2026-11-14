import { Card, CardContent, CardHeader } from "@workspace/ui/components/m3e/card";
import { Skeleton } from "@workspace/ui/components/m3e/skeleton";

export default function FloorStaffLoading() {
  return (
    <div className="space-y-6 p-5 sm:p-6 lg:p-8" role="status" aria-label="Loading floor service">
      <span className="sr-only">Loading tables and service tasks…</span>
      <div aria-hidden="true" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index}></Skeleton>
        ))}
      </div>
      <div aria-hidden="true" className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card>
          <CardHeader>
            <Skeleton></Skeleton>
            <Skeleton></Skeleton>
          </CardHeader>
          <CardContent>
            <Skeleton></Skeleton>
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index}></Skeleton>
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Skeleton></Skeleton>
          <Skeleton></Skeleton>
        </div>
      </div>
    </div>
  );
}
