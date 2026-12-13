import { Segmented } from "../ui";
import type { NutritionSegment } from "./segment";

const SEGMENTS = [
  { value: "dia", label: "Día", href: "/app/nutricion" },
  { value: "recetas", label: "Recetas", href: "/app/nutricion/recetas" },
  { value: "objetivo", label: "Objetivo", href: "/app/nutricion/objetivo" },
];

/** Día, Recetas and Objetivo under the page title, as the shared segmented control (links). */
export function NutritionSegments({ segment }: { segment: NutritionSegment }) {
  return <div className="nutrition-segments"><Segmented label="Secciones de Nutrición" options={SEGMENTS} value={segment} /></div>;
}
