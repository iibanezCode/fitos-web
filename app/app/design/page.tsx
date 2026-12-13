import type { Metadata } from "next";
import { Catalog } from "../../catalog/Catalog";

// The component catalog (DSN-R05): signed-in through the /app layout, unlisted and noindex.
export const metadata: Metadata = { title: "Catálogo · FitOS", robots: { index: false, follow: false } };

export default function DesignPage() {
  return <Catalog />;
}
