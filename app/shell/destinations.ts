import { House, Dumbbell, ChartNoAxesColumn, Utensils } from "lucide-react";
import { segmentRoute } from "../app/entreno/segment";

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

export type Back = { label: string; href: string };
const NUTRITION_SCREENS = /^\/app\/nutricion\/(anadir|comidas|objetivo|recetas(\/nueva|\/[^/]+(\/editar)?)?)$/;
const ENTRENO_SCREENS = /^\/app\/entreno\/(cardio|ejercicios|rutinas(\/archivadas|\/nueva|\/[^/]+)?)$/;
/** The fixed parent of a secondary screen; null for tab roots, the full-screen logger and unknown paths. */
export function backForPath(path: string): Back | null {
  const clean = path.length > 1 ? path.replace(/\/$/, "") : path;
  if (NUTRITION_SCREENS.test(clean)) return { label: "Nutrición", href: "/app/nutricion" };
  const exercise = clean.match(/^\/app\/entreno\/ejercicios\/[^/]+$/);
  if (exercise) return { label: "Ejercicios", href: "/app/entreno/ejercicios" };
  const editor = clean.match(/^(\/app\/entreno\/rutinas\/[^/]+)\/editar$/);
  if (editor) return { label: "Rutina", href: editor[1] };
  if (/^\/app\/entreno\/sesiones\/[^/]+$/.test(clean) && clean !== "/app/entreno/sesiones/nueva") return { label: "Sesiones", href: segmentRoute("sesiones") };
  if (ENTRENO_SCREENS.test(clean)) return { label: "Entreno", href: "/app/entreno" };
  if (/^\/app\/ajustes\/(perfil|preferencias|seguridad|datos)$/.test(clean)) return { label: "Ajustes", href: "/app/ajustes" };
  if (["/app/ajustes", "/app/asistente", "/app/comunidad", "/app/notificaciones"].includes(clean)) return { label: "Hoy", href: "/app/hoy" };
  return null;
}
