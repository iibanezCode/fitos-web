import { cx } from "./classes";
import "./ui.css";
import type { SkeletonVariant } from "./variants";

const Block = ({ name }: { name?: string }) => <div className={cx("ui-skeleton-block", name && `ui-skeleton-${name}`)} />;

function Shape({ variant }: { variant: SkeletonVariant }) {
  if (variant === "page") {
    return (
      <>
        <Block name="eyebrow" />
        <Block name="title" />
        <section className="ui-skeleton-card">
          <Block name="heading" />
          <div className="ui-skeleton-row">
            <Block name="ring" />
            <div className="ui-skeleton-lines">
              <Block name="figure" />
              <Block name="short" />
            </div>
          </div>
        </section>
        <section className="ui-skeleton-card">
          <Block name="heading" />
          <Block name="line" />
          <Block name="short" />
          <Block name="short" />
        </section>
      </>
    );
  }
  if (variant === "card") {
    return (
      <section className="ui-skeleton-card">
        <Block name="heading" />
        <Block name="figure" />
        <Block name="line" />
        <Block name="short" />
      </section>
    );
  }
  if (variant === "list") {
    return (
      <>
        {[0, 1, 2].map((row) => (
          <div className="ui-skeleton-item" key={row}>
            <Block name="line" />
            <Block name="short" />
          </div>
        ))}
      </>
    );
  }
  return (
    <>
      <Block name="line" />
      <Block name="short" />
    </>
  );
}

/**
 * Carved-small blocks on the final layout with a pulse that stops under reduced motion (DESIGN.md
 * «Empty, loading, and error states»). The label is the visually hidden text; with status (the
 * default) it is a role="status" named by the same text, since a status takes no name from content.
 */
export function Skeleton({ variant = "lines", label, status = true }: { variant?: SkeletonVariant; label: string; status?: boolean }) {
  return (
    <div className={cx("ui-skeleton", `ui-skeleton--${variant}`)}>
      <div className="ui-skeleton-shape" aria-hidden="true">
        <Shape variant={variant} />
      </div>
      {status ? (
        <p className="sr-only" role="status" aria-label={label}>
          {label}
        </p>
      ) : (
        <p className="sr-only">{label}</p>
      )}
    </div>
  );
}
