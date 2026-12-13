import {Flag} from 'lucide-react';
import type {Ref} from 'react';
import type {Unit} from '../account/api';
import {formatVolume} from '../history/format';
import {progressMessage} from '../progress/api';
import {TargetReadout} from '../progress/TargetReadout';
import type {TrainingProgress, WeekProgress} from '../progress/types';
import {Button, Ring, Skeleton} from '../ui';
import {CardError} from './CardError';
import {HoyCard} from './HoyCard';
import {sessions as sessionsLabel} from './format';
import {weeksLabel} from './StreakSheet';

/** Entreno: this week's sessions against the target as a ring, the volume and the streak badge (NAV-R03, NAV-040). */
export function EntrenoCard({loading, week, error, expired, training, units, onRetry, badge, onStreak}: {
  loading: boolean;
  week: WeekProgress | null;
  error: unknown;
  expired: boolean;
  training: TrainingProgress | null;
  units: Unit;
  onRetry: () => void;
  badge: Ref<HTMLButtonElement>;
  onStreak: () => void;
}) {
  const streak = !loading && training && training.streak.current_weeks > 0 ? training.streak.current_weeks : 0;
  const failed = !loading && Boolean(error);
  const count = week?.sessions ?? 0;
  const target = training?.target.sessions_per_week;
  return (
    <HoyCard
      title="Entreno"
      href="/app/entreno?segmento=sesiones"
      actions={(failed || streak > 0) && (
        <>
          {failed && <CardError message={progressMessage(error)} expired={expired} retryLabel="Actualizar resumen" onRetry={onRetry} />}
          {streak > 0 && <Button ref={badge} icon={<Flag />} aria-haspopup="dialog" onClick={onStreak}>{weeksLabel(streak)}</Button>}
        </>
      )}
    >
      {loading ? <Skeleton variant="lines" label="Cargando…" status={false} /> : failed ? <p className="hoy-note">No disponible</p> : (
        <div className="hoy-split">
          {target !== undefined && (
            <Ring goal label="Sesiones esta semana" value={count} max={target} valueText={`${count} de ${sessionsLabel(target)}`} figure={`${count}/${target}`} />
          )}
          <div className="hoy-figures">
            <strong className="hoy-figure">{count} {count === 1 ? 'sesión' : 'sesiones'} esta semana</strong>
            <p className="hoy-detail"><span>{formatVolume(week?.volume_kg ?? 0, units)}</span> de volumen</p>
            {training && <TargetReadout target={training.target} />}
          </div>
        </div>
      )}
    </HoyCard>
  );
}
