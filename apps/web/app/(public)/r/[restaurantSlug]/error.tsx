"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { IconAlertTriangle } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";
import { Text } from "@workspace/ui/components/typography";

import { CustomerStateScreen } from "@/components/customer/customer-state-screen";

export default function CustomerOrderingError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const pathname = usePathname();
  const restaurantHome = pathname.match(/^\/r\/[^/]+/)?.[0] ?? "/";
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <CustomerStateScreen
      actions={
        <>
          <Button onClick={retry}>Try again</Button>
          <Button
            nativeButton={false}
            role="link"
            render={<Link href={restaurantHome} />}
            variant="outline"
          >
            Return to the menu
          </Button>
        </>
      }
      description="Your saved cart and submitted orders have not been removed. Try loading this screen again."
      icon={<IconAlertTriangle className="size-8" />}
      statusLabel="Something went wrong"
      title="We couldn’t load this page"
      tone="error"
    >
      <Text variant="body">If the problem continues, show this screen to a member of staff.</Text>
    </CustomerStateScreen>
  );
}
