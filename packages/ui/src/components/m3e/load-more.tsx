"use client";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

type LoadMoreProps = {
  hasMore: boolean;
  onLoadMore: () => void;
  controls?: string;
  loading?: boolean;
};

export function LoadMore({ hasMore, onLoadMore, controls, loading = false }: LoadMoreProps) {
  return (
    <Button
      variant="outlined"
      disabled={loading || !hasMore}
      focusableWhenDisabled
      aria-busy={loading || undefined}
      aria-controls={controls}
      onClick={() => {
        hapticFeedback("selection");
        onLoadMore();
      }}
    >
      {loading ? "Loading more…" : hasMore ? "Load more" : "All results loaded"}
      {hasMore && !loading && <Icon name="arrow_downward" />}
    </Button>
  );
}
