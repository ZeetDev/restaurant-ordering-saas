"use client";

import { Fragment } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from "@workspace/ui/components/m3e/pagination";
import { Typography } from "@workspace/ui/components/m3e/typography";
import { useIsMobile } from "@workspace/ui/hooks/use-mobile";

type PaginationControlsProps = {
  label?: string;
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
};

function visiblePages(page: number, pageCount: number) {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, pageCount];
  if (page >= pageCount - 3)
    return [1, pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1, pageCount];
  return [1, page - 1, page, page + 1, pageCount];
}

export function PaginationControls({
  label = "Results pages",
  page,
  pageCount,
  onPageChange,
}: PaginationControlsProps) {
  const isMobile = useIsMobile();
  if (pageCount <= 1) return null;

  const current = Math.min(Math.max(1, page), pageCount);
  const pages = visiblePages(current, pageCount);

  function changePage(next: number) {
    if (next === current || next < 1 || next > pageCount) return;
    hapticFeedback("selection");
    onPageChange(next);
  }

  return (
    <Pagination aria-label={label}>
      <PaginationContent className="flex-wrap justify-center">
        <PaginationItem>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous page"
            disabled={current === 1}
            focusableWhenDisabled
            onClick={() => changePage(current - 1)}
          >
            <Icon name="chevron_left" />
          </Button>
        </PaginationItem>
        {isMobile && pageCount > 3 ? (
          <PaginationItem>
            <Typography as="span" variant="B2" aria-current="page">
              <span className="sr-only">
                Page {current} of {pageCount}
              </span>
              <span aria-hidden="true">
                Page <SlidingNumber value={current} /> of <SlidingNumber value={pageCount} />
              </span>
            </Typography>
          </PaginationItem>
        ) : (
          pages.map((number, index) => (
            <Fragment key={number}>
              {number - (pages[index - 1] ?? 0) > 1 && (
                <PaginationItem>
                  <PaginationEllipsis />
                </PaginationItem>
              )}
              <PaginationItem>
                <Button
                  variant={number === current ? "tonal" : "ghost"}
                  size="icon"
                  aria-label={`Page ${number}`}
                  aria-current={number === current ? "page" : undefined}
                  onClick={() => changePage(number)}
                >
                  {number}
                </Button>
              </PaginationItem>
            </Fragment>
          ))
        )}
        <PaginationItem>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next page"
            disabled={current === pageCount}
            focusableWhenDisabled
            onClick={() => changePage(current + 1)}
          >
            <Icon name="chevron_right" />
          </Button>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
