import { Skeleton } from "../ui";

// A route under /app that is still loading (DSN-R09): the shared page skeleton inside the shell.
export default function Loading() {
  return <Skeleton variant="page" label="Cargando…" />;
}
