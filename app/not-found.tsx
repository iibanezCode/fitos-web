import { connection } from "next/server";
import { NotFound } from "./status/NotFound";

// Rendered per request so the page knows the path it answers 404 for.
export default async function RootNotFound() {
  await connection();
  return <NotFound />;
}
