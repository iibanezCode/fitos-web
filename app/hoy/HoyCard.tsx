import Link from 'next/link';
import {ChevronRight} from 'lucide-react';
import {useId, type ReactNode} from 'react';
import {Card} from '../ui';

/**
 * A Hoy domain card (DESIGN.md «Today dashboard»): a carved card that navigates. The card link wraps
 * the title and the figures; controls that cannot live inside a link (the streak badge, Añadir
 * comida, Fijar un objetivo, an error with its retry) follow it in the actions.
 */
export function HoyCard({title, href, children, actions}: {title: string; href: string; children: ReactNode; actions?: ReactNode}) {
  const id = useId();
  return (
    <Card as="section" aria-labelledby={id}>
      <div className="hoy-tile">
        <Link className="hoy-tile-link" href={href}>
          <div className="hoy-card-head">
            <h2 id={id}>{title}</h2>
            <span className="hoy-card-more" aria-hidden="true">Ver<ChevronRight /></span>
          </div>
          {children}
        </Link>
        {actions && <div className="hoy-tile-actions">{actions}</div>}
      </div>
    </Card>
  );
}
