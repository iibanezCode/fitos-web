import { connection } from "next/server";

async function isApiAvailable(): Promise<boolean> {
  const apiUrl = process.env.FITOS_API_URL ?? "http://127.0.0.1:8000";

  try {
    const response = await fetch(new URL("/api/health", apiUrl), {
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    });

    if (!response.ok) return false;

    const health: unknown = await response.json();
    return (
      typeof health === "object" &&
      health !== null &&
      "service" in health &&
      health.service === "fitos-backend" &&
      "status" in health &&
      health.status === "ok"
    );
  } catch {
    return false;
  }
}

export default async function Home() {
  await connection();
  const apiAvailable = await isApiAvailable();

  return (
    <main>
      <h1>FitOS</h1>
      <p>{apiAvailable ? "API conectada" : "API no disponible"}</p>
    </main>
  );
}
