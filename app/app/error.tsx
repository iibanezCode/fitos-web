"use client";

import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import "../status/status.css";

// A screen under /app that fails (DSN-R09): the shell stays, no trace or internal code is shown.
export default function ScreenError({ reset }: { error: unknown; reset: () => void }) {
  return (
    <div className="status-callout" role="alert">
      <TriangleAlert aria-hidden="true" />
      <div>
        <p><b>No se ha podido cargar esta pantalla</b></p>
        <p className="status-detail">Comprueba tu conexión y vuelve a intentarlo. Tus datos guardados no se han perdido.</p>
      </div>
      <div className="status-actions">
        <button className="status-button primary" type="button" onClick={() => reset()}>Reintentar</button>
        <Link className="status-button" href="/app/hoy">Ir a Hoy</Link>
      </div>
    </div>
  );
}
