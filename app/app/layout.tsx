import type { ReactNode } from "react";
import { Suspense } from "react";
import { Shell } from "../shell/Shell";

export default function AppLayout({ children }: { children: ReactNode }) {
  return <Suspense><Shell>{children}</Shell></Suspense>;
}
