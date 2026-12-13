"use client";

import { usePathname } from "next/navigation";
import AppLayout from "../app/layout";
import { Lockup } from "../shell/Logo";
import { ButtonLink, PageHeader } from "../ui";
import "./status.css";

// The not-found page of DSN-R09. Every unknown route reaches app/not-found.tsx with a 404;
// under /app it is drawn inside the shell, elsewhere on its own with the lockup.
export function NotFound() {
  const inApp = (usePathname() ?? "").startsWith("/app/");
  if (inApp) {
    return (
      <AppLayout>
        <div className="status-page">
          <span className="status-code">404</span>
          <PageHeader title="Esta página no existe" />
          <p>Vuelve a Hoy o usa la navegación de abajo.</p>
          <ButtonLink variant="primary" href="/app/hoy">Ir a Hoy</ButtonLink>
        </div>
      </AppLayout>
    );
  }
  return (
    <main className="status-page">
      <Lockup />
      <span className="status-code">404</span>
      <PageHeader title="No encontramos esta página" />
      <p>Puede que el enlace esté mal escrito o que la página ya no exista.</p>
      <ButtonLink variant="primary" href="/app/hoy">Ir a Hoy</ButtonLink>
    </main>
  );
}
