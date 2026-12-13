"use client";

import { Button, ButtonLink, Callout } from "../ui";
import "../status/status.css";

// A screen under /app that fails (DSN-R09): the shell stays, no trace or internal code is shown.
// Reintentar is the page's main action, so it is primary (mockup 06, product owner 2026-12-13).
export default function ScreenError({ reset }: { error: unknown; reset: () => void }) {
  return (
    <div className="status-error">
      <Callout
        tone="error"
        alert
        title="No se ha podido cargar esta pantalla"
        actions={
          <>
            <Button variant="primary" onClick={() => reset()}>Reintentar</Button>
            <ButtonLink href="/app/hoy">Ir a Hoy</ButtonLink>
          </>
        }
      >
        Comprueba tu conexión y vuelve a intentarlo. Tus datos guardados no se han perdido.
      </Callout>
    </div>
  );
}
