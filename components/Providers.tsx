"use client";

import { SessionProvider } from "next-auth/react";
import { LanguageProvider, type Lang } from "@/lib/i18n";
import { GuestProvider } from "@/lib/guest";
import { ProgressProvider } from "@/lib/progress";
import type { ReactNode } from "react";

export default function Providers({
  children,
  initialLang = "en",
}: {
  children: ReactNode;
  initialLang?: Lang;
}) {
  return (
    <SessionProvider>
      <LanguageProvider initialLang={initialLang}>
        <GuestProvider>
          <ProgressProvider>{children}</ProgressProvider>
        </GuestProvider>
      </LanguageProvider>
    </SessionProvider>
  );
}
