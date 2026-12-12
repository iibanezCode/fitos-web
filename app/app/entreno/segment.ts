export type Segment = "rutinas" | "sesiones";
export function resolveSegment(value: string | string[] | undefined): Segment {
  return value === "sesiones" ? "sesiones" : "rutinas";
}
export function segmentRoute(segment: Segment): string {
  return `/app/entreno?segmento=${segment}`;
}
