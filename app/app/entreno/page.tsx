import { SegmentedControl } from "../../shell/SegmentedControl";
import { resolveSegment } from "./segment";

export default async function Entreno({ searchParams }: { searchParams: Promise<{ segmento?: string | string[] }> }) {
  const segment = resolveSegment((await searchParams).segmento);
  return <><h1>Entreno</h1><SegmentedControl segment={segment} /><h2>{segment === "rutinas" ? "Rutinas" : "Sesiones"}</h2></>;
}
