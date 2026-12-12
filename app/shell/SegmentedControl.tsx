import Link from "next/link";
import { segmentRoute, type Segment } from "../app/entreno/segment";

export function SegmentedControl({ segment }: { segment: Segment }) {
  return <nav aria-label="Secciones de Entreno" className="segmented-control">
    <Link href={segmentRoute("rutinas")} aria-current={segment === "rutinas" ? "page" : undefined}>Rutinas</Link>
    <Link href={segmentRoute("sesiones")} aria-current={segment === "sesiones" ? "page" : undefined}>Sesiones</Link>
  </nav>;
}
