import { Empty, EmptyContent, EmptyHeader, EmptyMedia } from "@workspace/ui/components/m3e/empty";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";
import type { ReactNode } from "react";

type NoResultsStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  headingAs?: "h2" | "h3";
};

export function NoResultsState({
  title,
  description,
  action,
  headingAs = "h3",
}: NoResultsStateProps) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon name="search" />
        </EmptyMedia>
        <Typography as={headingAs} variant="S2">
          {title}
        </Typography>
        {description && (
          <Typography variant="B2" tone="muted">
            {description}
          </Typography>
        )}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}
