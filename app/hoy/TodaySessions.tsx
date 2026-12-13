import {cardioFigures, formatDuration, isCardio, routineName, sessionName} from '../history/format';
import {progressMessage} from '../progress/api';
import {formatTime} from '../progress/format';
import type {TodaySession} from '../progress/types';
import {ButtonLink, Card, ListRow, Skeleton} from '../ui';
import {CardError} from './CardError';

/** Today's sessions below the cards (NAV-R03): always shown, as a carved list with «Ver sesión» on each row. */
export function TodaySessions({loading, items, error, expired, history, timeZone, onRetry}: {
  loading: boolean;
  items: TodaySession[] | null;
  error: unknown;
  expired: boolean;
  history: boolean | null;
  timeZone: string;
  onRetry: () => void;
}) {
  return (
    <section className="hoy-timeline" aria-label="Sesiones de hoy">
      <h2>Sesiones de hoy</h2>
      {loading ? <Skeleton variant="card" label="Cargando resumen…"/> : error ? (
        <CardError message={progressMessage(error)} expired={expired} retryLabel="Actualizar resumen" onRetry={onRetry} />
      ) : items && items.length > 0 ? (
        <Card as="ul">
          {items.map((item) => (
            <ListRow
              key={item.id}
              title={isCardio(item) ? sessionName(item) : routineName(item.routine_name)}
              detail={(
                <span className="hoy-session-meta">
                  <time dateTime={item.started_at}>{formatTime(item.started_at, timeZone)}</time>
                  {isCardio(item) ? (
                    <>
                      <span>Cardio</span>
                      {cardioFigures(item).map((figure) => <span key={figure}>{figure}</span>)}
                    </>
                  ) : <span>{formatDuration(item.duration_s)}</span>}
                </span>
              )}
              action={<ButtonLink variant="tertiary" href={'/app/entreno/sesiones/' + encodeURIComponent(item.id)}>Ver sesión</ButtonLink>}
            />
          ))}
        </Card>
      ) : history === true ? <p className="hoy-note">sin sesiones hoy</p> : null}
    </section>
  );
}
