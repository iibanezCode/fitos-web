import Link from "next/link";
import type { NutritionSegment } from "./segment";

export function NutritionSegments({ segment }: { segment: NutritionSegment }) {
  return <nav aria-label="Secciones de Nutrición" className="segmented-control nutrition-segments">
    <Link href="/app/nutricion" aria-current={segment === "dia" ? "page" : undefined}>Día</Link>
    <Link href="/app/nutricion/recetas" aria-current={segment === "recetas" ? "page" : undefined}>Recetas</Link>
    <Link href="/app/nutricion/objetivo" aria-current={segment === "objetivo" ? "page" : undefined}>Objetivo</Link>
  </nav>;
}
