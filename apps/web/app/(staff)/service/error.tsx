"use client";

import { useRouter } from "next/navigation";

import { Button } from "@workspace/ui/components/button";
import { Notice } from "@workspace/ui/components/notice";

export default function ServiceError({ reset }: { reset: () => void }) {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-xl p-5 sm:p-8">
      <Notice tone="error" title="Service workspace couldn’t load">
        Your saved preview work is preserved. Try loading the latest service again.
      </Notice>
      <Button
        className="mt-5"
        onClick={() => {
          router.refresh();
          reset();
        }}
      >
        Try again
      </Button>
    </main>
  );
}
