import "../status/status.css";

// A route under /app that is still loading (DSN-R09): a carved skeleton inside the shell.
export default function Loading() {
  return (
    <div>
      <div className="skeleton" aria-hidden="true">
        <div className="skeleton-block skeleton-eyebrow" />
        <div className="skeleton-block skeleton-title" />
        <section className="skeleton-card">
          <div className="skeleton-block skeleton-heading" />
          <div className="skeleton-row">
            <div className="skeleton-block skeleton-ring" />
            <div className="skeleton-lines">
              <div className="skeleton-block skeleton-figure" />
              <div className="skeleton-block skeleton-line short" />
            </div>
          </div>
        </section>
        <section className="skeleton-card">
          <div className="skeleton-block skeleton-heading" />
          <div className="skeleton-block skeleton-line" />
          <div className="skeleton-block skeleton-line short" />
          <div className="skeleton-block skeleton-line short" />
        </section>
      </div>
      <p className="sr-only" role="status">Cargando…</p>
    </div>
  );
}
