"use client";

import { Mark } from "./shell/Logo";
import { THEME_COOKIE, type Theme } from "./design/theme";
import { Button, PageHeader } from "./ui";
import "./styles.css";
import "./status/status.css";

// The root layout is replaced, so its theme script does not run: read the cookie here.
function cookieTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return new RegExp(`(?:^|;\\s*)${THEME_COOKIE}=dark(?:;|$)`).test(document.cookie) ? "dark" : "light";
}

// A failure of the root layout (DSN-R09): its own document with the compact mark and Recargar.
// Next passes the error; the page shows neither its message nor its digest.
export default function GlobalError(_: { error: unknown }) {
  return (
    <html lang="es" data-theme={cookieTheme()} suppressHydrationWarning>
      <head>
        <title>FitOS</title>
      </head>
      <body>
        <main className="status-page">
          <Mark />
          <PageHeader title="Algo ha fallado" />
          <p>FitOS no ha podido mostrar esta página. Recarga para volver a intentarlo.</p>
          <Button variant="primary" onClick={() => window.location.reload()}>Recargar</Button>
        </main>
      </body>
    </html>
  );
}
