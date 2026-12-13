import "./ui.css";

/** Small wait indicator: decorative inside a busy Button, a status with hidden text when labelled. */
export function Spinner({ label }: { label?: string }) {
  if (!label) return <span className="ui-spinner" aria-hidden="true" />;
  return (
    <span className="ui-spinner ui-spinner--labelled" role="status">
      <span className="ui-spinner-ring" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
