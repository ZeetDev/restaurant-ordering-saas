"use client";

import { useCallback, useId, useRef, useState } from "react";
import dynamic from "next/dynamic";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTopBar,
  DialogTrigger,
} from "@workspace/ui/components/m3e/dialog";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { formatMenuJson } from "@/lib/menu-json-format";

const MenuJsonEditor = dynamic(() => import("./menu-json-editor").then((m) => m.MenuJsonEditor), {
  ssr: false,
  loading: () => (
    <Typography role="status" className="p-6">
      Loading JSON editor…
    </Typography>
  ),
});

export function MenuQuickAdd({
  disabled,
  onImport,
}: {
  disabled: boolean;
  onImport: (source: string) => { ok: true } | { ok: false; errors: readonly string[] };
}) {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState("");
  const [errors, setErrors] = useState<readonly string[]>([]);
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const { feedback } = useHaptics();
  const hasSource = !!source.trim();
  const changeSource = useCallback((next: string) => {
    setSource(next);
    setErrors([]);
  }, []);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) feedback("tap");
      }}
    >
      <DialogTrigger render={<Button variant="tonal" disabled={disabled} />}>
        Quick add
      </DialogTrigger>
      <DialogContent
        variant="fullscreen"
        className="pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
        initialFocus={heading}
      >
        <DialogTopBar divider>
          <DialogTitle ref={heading} tabIndex={-1}>
            Quick add menu items
          </DialogTitle>
          <DialogClose
            onClick={() => feedback("tap")}
            render={
              <Button type="button" variant="ghost" size="icon" aria-label="Close Quick add" />
            }
          >
            <Icon name="close" />
          </DialogClose>
        </DialogTopBar>
        <DialogBody className="flex flex-col overflow-hidden border-0 group-data-[variant=fullscreen]/dialog:p-0">
          <form
            id={`${id}-form`}
            className="flex min-h-0 min-w-0 flex-1 flex-col"
            onSubmit={(event) => {
              event.preventDefault();
              if (!open || !hasSource) return;
              const formatted = formatMenuJson(source);
              const result = onImport(formatted);
              if (!result.ok) {
                setSource(formatted);
                setErrors(result.errors);
                feedback("error");
                return;
              }
              setSource("");
              setErrors([]);
              setOpen(false);
              feedback("success");
            }}
          >
            {open && (
              <MenuJsonEditor
                id={id}
                value={source}
                importErrors={errors}
                onChange={changeSource}
              />
            )}
          </form>
        </DialogBody>
        <DialogFooter>
          <Button type="submit" form={`${id}-form`} disabled={!hasSource}>
            Add items
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
