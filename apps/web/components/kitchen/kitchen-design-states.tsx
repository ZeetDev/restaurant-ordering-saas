"use client";

import {
  Alert as NativeM3Alert,
  AlertDescription as NativeM3AlertDescription,
} from "@workspace/ui/components/m3e/alert";
import { Button } from "@workspace/ui/components/m3e/button";
import { Icon } from "@workspace/ui/components/m3e/icon";

import { DedicatedWorkspaceLink as Link } from "@/components/service/dedicated-workspace-link";

import { kitchenScreenPreviews } from "@/data/static/kitchen-settings";

import { KitchenActivityBadge } from "./kitchen-activity";
import { useKitchenPreview } from "./kitchen-preview-provider";
import styles from "./kitchen-workspace.module.css";

export function KitchenDesignStates() {
  const { setConnected } = useKitchenPreview();
  return (
    <div className={styles.workspace}>
      <NativeM3Alert variant={"default"} role={"status"}>
        {<Icon name="info" className="size-4" />}
        <NativeM3AlertDescription>
          Explore all six kitchen screens with sample data. Opening an empty or offline screen keeps
          your working tickets and menu edits.
        </NativeM3AlertDescription>
      </NativeM3Alert>
      <section aria-label="Kitchen screen previews" className={styles.previewList}>
        {kitchenScreenPreviews.map((screen) => (
          <Link
            key={screen.code}
            href={screen.href}
            onClick={() => {
              if (screen.code === "K5") setConnected(false);
            }}
            className={styles.previewLink}
          >
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-3">
                <span className="text-title-large font-semibold">{screen.title}</span>
                {screen.code === "K2" ? (
                  <KitchenActivityBadge id="R-204" />
                ) : (
                  screen.code !== "K6" && <KitchenActivityBadge group={screen.group} />
                )}
              </span>
              <span className="mt-2 block text-body-medium text-muted-foreground">
                {screen.description}
              </span>
            </span>
            <Icon name="arrow_forward" aria-hidden="true" className="size-5 shrink-0" />
          </Link>
        ))}
      </section>
      <section className={`${styles.panel} grid gap-4`} aria-labelledby="kitchen-feedback-previews">
        <h2 id="kitchen-feedback-previews" className="text-title-large font-bold">
          Loading & recovery
        </h2>
        <p className="text-body-medium text-muted-foreground">
          Inspect the loading layout and unexpected-error feedback without interrupting the working
          preview.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            render={<Link href="/kitchen/design-states/loading" />}
            nativeButton={false}
            variant={"outline"}
          >
            Loading preview
          </Button>
          <Button
            render={<Link href="/kitchen/design-states/error" />}
            nativeButton={false}
            variant={"outline"}
          >
            Error preview
          </Button>
        </div>
      </section>
    </div>
  );
}
