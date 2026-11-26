"use client";

import Image from "next/image";

import { Button } from "@workspace/ui/components/m3e/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/m3e/dropdown-menu";

import { emailInbox } from "@/lib/email-inbox";

import { emailInboxes } from "@/data/static/email-inboxes";

export function AuthInboxButton({ email }: { email: string }) {
  const inbox = emailInbox(email);
  if (!inbox) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button type="button" size="md" />}>
        Open email
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {emailInboxes.map((provider) => (
          <DropdownMenuItem
            key={provider.name}
            render={<a href={provider.href} target="_blank" rel="noopener noreferrer" />}
          >
            <Image
              src={provider.icon}
              alt=""
              width={20}
              height={20}
              className="size-5 object-contain"
            />
            {provider.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
