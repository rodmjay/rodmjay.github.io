// RVP System's own root layout (es): its own <html>, header and footer (src/rvp/news/Layout.tsx), never the personal
// site's shell. A .site.tsx file: compiled only in the RVP site build, RVP_SITE=1 (next.config.mjs).
import type { ReactNode } from "react";
import { NewsLayout } from "@/rvp/news/Layout";

export const viewport = { width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: ReactNode }) {
  return <NewsLayout lang="es">{children}</NewsLayout>;
}
