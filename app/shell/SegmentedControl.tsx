import { Segmented } from "../ui";
import { segmentRoute, type Segment } from "../app/entreno/segment";

export function SegmentedControl({ segment }: { segment: Segment }) {
  return (
    <Segmented
      label="Secciones de Entreno"
      value={segment}
      options={[
        { value: "rutinas", label: "Rutinas", href: segmentRoute("rutinas") },
        { value: "sesiones", label: "Sesiones", href: segmentRoute("sesiones") },
      ]}
    />
  );
}
