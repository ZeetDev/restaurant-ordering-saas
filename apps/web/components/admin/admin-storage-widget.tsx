"use client";

import { Badge } from "@workspace/ui/components/m3e/badge";
import { Card, CardContent } from "@workspace/ui/components/m3e/card";
import { Progress } from "@workspace/ui/components/m3e/progress";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { adminStoragePreview } from "@/data/static/admin-storage";

export function AdminStorageWidget() {
  const { usedGb, capacityGb, statusLabel } = adminStoragePreview;
  const usage = `${usedGb} GB of ${capacityGb} GB used`;

  return (
    <Card size="sm" role="group" aria-label="Storage preview">
      <CardContent className="grid gap-3">
        <div className="flex items-center justify-between gap-2">
          <Typography as="h2" variant="S3">
            Storage
          </Typography>
          <Badge variant="tertiary">{statusLabel}</Badge>
        </div>
        <Progress
          variant="wavy"
          value={(usedGb / capacityGb) * 100}
          aria-label="Storage used"
          aria-valuetext={`${usage}. Sample usage.`}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography variant="B2">{usage}</Typography>
          <Typography variant="Caption" tone="muted">
            Sample
          </Typography>
        </div>
      </CardContent>
    </Card>
  );
}
