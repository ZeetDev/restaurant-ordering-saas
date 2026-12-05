"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { Typography } from "@workspace/ui/components/m3e/typography";

import type { NestUser } from "@/lib/auth/nest-transport";

import { AuthActionError } from "./auth-field";
import { AuthHeading } from "./auth-shell";

const sessionKey = ["nest-auth", "session"] as const;
const sessionUrl = "/api/nest-auth/session";
const channelName = "table-service-api-session";

export function NestAccount() {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <NestAccountContent />
    </QueryClientProvider>
  );
}

function NestAccountContent() {
  const queryClient = useQueryClient();
  const channel = useRef<BroadcastChannel | null>(null);
  const [logoutNotice, setLogoutNotice] = useState("");
  const [sessionEnded, setSessionEnded] = useState(false);
  const lookup = useQuery({
    queryKey: sessionKey,
    enabled: !sessionEnded,
    retry: false,
    queryFn: async ({ signal }): Promise<NestUser | null> => {
      const response = await fetch(sessionUrl, { method: "POST", signal, cache: "no-store" });
      if (response.status === 401) return null;
      if (!response.ok) throw new Error("Couldn’t check your session.");
      const { user } = (await response.json()) as { user: NestUser };
      return user;
    },
  });

  async function clearAccount() {
    setSessionEnded(true);
    await queryClient.cancelQueries({ queryKey: sessionKey });
    queryClient.setQueryData(sessionKey, null);
  }

  useEffect(() => {
    if (!("BroadcastChannel" in window)) return;
    const connection = new BroadcastChannel(channelName);
    channel.current = connection;
    connection.onmessage = (event) => {
      if (event.data !== "signed-out") return;
      setSessionEnded(true);
      void queryClient.cancelQueries({ queryKey: sessionKey }).then(() => {
        queryClient.setQueryData(sessionKey, null);
      });
    };
    return () => {
      connection.close();
      channel.current = null;
    };
  }, [queryClient]);

  useEffect(() => {
    if (lookup.data && !sessionEnded) window.location.replace("/workspace");
  }, [lookup.data, sessionEnded]);

  const logout = useMutation({
    mutationFn: async () => {
      const response = await fetch(sessionUrl, { method: "DELETE", cache: "no-store" });
      if (!response.ok) throw new Error("Couldn’t sign out. Try again.");
      return ((await response.json()) as { revoked: boolean }).revoked;
    },
    onMutate: () => queryClient.cancelQueries({ queryKey: sessionKey }),
    onSuccess: async (revoked) => {
      await clearAccount();
      channel.current?.postMessage("signed-out");
      if (revoked) hapticFeedback("success");
      else
        setLogoutNotice("Signed out on this browser. The API couldn’t confirm session revocation.");
    },
  });

  const signOut = (
    <>
      <AuthActionError message={logout.error?.message ?? ""} />
      <Button
        size="md"
        variant="outline"
        className="mt-6 w-full"
        disabled={logout.isPending}
        aria-busy={logout.isPending}
        onClick={() => {
          hapticFeedback("tap");
          logout.mutate();
        }}
      >
        {logout.isPending ? "Signing out…" : "Sign out"}
      </Button>
    </>
  );

  if (sessionEnded || lookup.data === null)
    return (
      <>
        <AuthHeading
          title={logout.isSuccess ? "Signed out" : "Sign in to continue"}
          description={logoutNotice || undefined}
        />
        <Button size="md" className="w-full" nativeButton={false} render={<Link href="/sign-in" />}>
          Sign in
        </Button>
      </>
    );
  if (lookup.isPending) return <Typography role="status">Checking your session…</Typography>;
  if (lookup.isError)
    return (
      <>
        <AuthHeading
          title="Session unavailable"
          description="We couldn’t connect to account services."
        />
        <Button
          size="md"
          className="w-full"
          onClick={() => {
            hapticFeedback("tap");
            void lookup.refetch();
          }}
          disabled={lookup.isFetching || logout.isPending}
        >
          {lookup.isFetching ? "Checking session…" : "Try again"}
        </Button>
        {signOut}
      </>
    );

  return (
    <>
      <AuthHeading icon="person" title="Your account" />
      <Typography variant="S2">{lookup.data.name}</Typography>
      <Typography tone="muted" className="wrap-anywhere">
        {lookup.data.email}
      </Typography>
      <Typography variant="B2" className="mt-4">
        Opening your workspace…
      </Typography>
      {signOut}
    </>
  );
}
