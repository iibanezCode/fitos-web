import { House, Dumbbell, ChartNoAxesColumn, Utensils } from "lucide-react";

export const destinations = [
  { id: "hoy", label: "Hoy", title: "Hoy", href: "/app/hoy", icon: House },
  { id: "entreno", label: "Entreno", title: "Entreno", href: "/app/entreno", icon: Dumbbell },
  { id: "progreso", label: "Progreso", title: "Progreso", href: "/app/progreso", icon: ChartNoAxesColumn },
  { id: "nutricion", label: "Nutrición", title: "Nutrición", href: "/app/nutricion", icon: Utensils },
] as const;
export type Tab = typeof destinations[number]["id"];
export function tabForPath(path: string) {
  return destinations.find((tab) => path === tab.href || path.startsWith(tab.href + "/"));
}
export function titleForPath(path: string) {
  return path === "/app/ajustes" || path.startsWith("/app/ajustes/") ? "Ajustes" : path === "/app/asistente" || path.startsWith("/app/asistente/") ? "Asistente" : path === "/app/comunidad" || path.startsWith("/app/comunidad/") ? "Comunidad" : path === "/app/notificaciones" ? "Notificaciones" : tabForPath(path)?.title ?? "FitOS";
}
