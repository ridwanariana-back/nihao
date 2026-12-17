"use client";

import { SessionProvider } from "next-auth/react";
import { ProgressProvider } from "@/lib/progress";
import type { ReactNode } from "react";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ProgressProvider>{children}</ProgressProvider>
    </SessionProvider>
  );
}
