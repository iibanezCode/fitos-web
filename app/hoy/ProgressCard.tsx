import type {Unit} from '../account/api';
import {formatNumber, fromKg} from '../account/units';
import {bodyMessage} from '../progress/body-api';
import {formatChange, formatGoalWeight, formatWaist} from '../progress/body-format';
import type {BodySummary} from '../progress/body-types';
import {Meter, Sparkline, Stat, Skeleton} from '../ui';
import {CardError} from './CardError';
import {HoyCard} from './HoyCard';

/** Progreso: the latest weight, its 14-day change, the trend as a sparkline and the weight goal (NAV-014, NAV-044). */
export function ProgressCard({loading, body, error, expired, units, onRetry}: {loading: boolean; body: BodySummary | null; error: unknown; expired: boolean; units: Unit; onRetry: () => void}) {
  const failed = !loading && (Boolean(error) || body === null);
  return (
    <HoyCard
      title="Progreso"
      href="/app/progreso"
      actions={failed && Boolean(error) && <CardError message={bodyMessage(error)} expired={expired} retryLabel="Reintentar" onRetry={onRetry} />}
    >
      {loading ? <Skeleton variant="lines" label="Cargando…" status={false} /> : failed || !body ? <p className="hoy-note">No disponible</p> : !body.latest ? <p className="hoy-note">Sin mediciones</p> : (
        <Figures body={body} latest={body.latest} units={units} />
      )}
    </HoyCard>
  );
}

function Figures({body, latest, units}: {body: BodySummary; latest: NonNullable<BodySummary['latest']>; units: Unit}) {
  const change = body.delta_14d_kg;
  const trend = change !== null && body.trend && body.trend.length >= 2 ? body.trend.map((point) => point.weight_kg) : null;
  const goal = body.goal ?? null;
  const progress = goal ? (goal.reached ? 1 : goal.progress) : null;
  return (
    <>
      <Stat
        size="hero"
        label="Peso"
        value={formatNumber(fromKg(latest.weight_kg, units))}
        unit={units}
        change={change !== null ? `Cambio en 14 días: ${formatChange(change, units)}` : undefined}
        caption={change === null ? 'Sin tendencia todavía' : undefined}
      />
      {trend && <Sparkline values={trend} goal={goal?.weight_kg ?? null} />}
      {goal && progress !== null && (
        <Meter
          goal
          label={`Meta ${formatGoalWeight(goal.weight_kg, units)}`}
          value={progress}
          max={1}
          valueText={goal.reached ? 'Meta alcanzada' : `Faltan ${formatGoalWeight(goal.remaining_kg ?? 0, units)}`}
        />
      )}
      {latest.waist_cm !== null && <p className="hoy-detail">Cintura {formatWaist(latest.waist_cm)}</p>}
    </>
  );
}
