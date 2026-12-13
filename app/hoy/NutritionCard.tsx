import {nutritionMessage} from '../nutrition/api';
import type {NutritionDay} from '../nutrition/types';
import {ButtonLink, MacroLine, Meter, Ring, Skeleton} from '../ui';
import {CardError} from './CardError';
import {HoyCard} from './HoyCard';
import {grouped} from './format';

const MACROS = [['Proteína', 'protein'], ['Carbohidratos', 'carbs'], ['Grasas', 'fat']] as const;
const EMPTY = 'Aún no has registrado comidas hoy';

/** Nutrición from GET /nutrition/day: kcal against the target as a ring with the macros, or the totals (NAV-041 to NAV-043). */
export function NutritionCard({loading, day, error, expired, onRetry}: {loading: boolean; day: NutritionDay | null; error: unknown; expired: boolean; onRetry: () => void}) {
  const failed = !loading && Boolean(error);
  const target = day?.target ?? null;
  const totals = day?.totals ?? null;
  const ready = !loading && !failed && day !== null;
  const actions = failed ? <CardError message={nutritionMessage(error)} expired={expired} retryLabel="Reintentar" onRetry={onRetry} /> : ready && (!totals || !target) && (
    <>
      {!totals && <ButtonLink href="/app/nutricion/anadir">Añadir comida</ButtonLink>}
      {!target && <ButtonLink variant="tertiary" href="/app/nutricion/objetivo">Fijar un objetivo</ButtonLink>}
    </>
  );
  return (
    <HoyCard title="Nutrición" href="/app/nutricion" actions={actions}>
      {loading ? <Skeleton variant="lines" label="Cargando…" status={false} /> : !ready ? null : target ? (
        <>
          <div className="hoy-split">
            <Ring label="Energía" value={totals?.kcal ?? 0} max={target.kcal} valueText={`${grouped(totals?.kcal ?? 0)} de ${grouped(target.kcal)} kcal`} figure={grouped(totals?.kcal ?? 0)} />
            <div className="hoy-figures">
              {totals ? (
                <>
                  <strong className="hoy-figure">{remainingText(day?.remaining?.kcal ?? target.kcal - totals.kcal)}</strong>
                  <p className="hoy-detail">de {grouped(target.kcal)} kcal</p>
                </>
              ) : <p className="hoy-detail">{EMPTY}</p>}
            </div>
          </div>
          {totals && (
            <div className="hoy-meters">
              {MACROS.map(([label, key]) => (
                <Meter key={key} label={label} value={totals[key]} max={target[key]} valueText={`${grouped(totals[key])} / ${grouped(target[key])} g${totals[key] > target[key] ? ' · por encima' : ''}`} />
              ))}
            </div>
          )}
        </>
      ) : totals ? (
        <div className="hoy-figures">
          <strong className="hoy-figure">{grouped(totals.kcal)} kcal hoy</strong>
          <MacroLine protein={totals.protein} carbs={totals.carbs} fat={totals.fat} digits={0} />
        </div>
      ) : <p className="hoy-detail">{EMPTY}</p>}
    </HoyCard>
  );
}

function remainingText(kcal: number) {
  const rounded = Math.round(kcal);
  return rounded >= 0 ? `${grouped(rounded)} kcal restantes` : `${grouped(-rounded)} kcal por encima`;
}
