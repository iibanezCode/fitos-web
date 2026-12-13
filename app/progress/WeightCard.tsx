'use client';
import type {Ref} from 'react';
import type {Unit} from '../account/api';
import {Button, Card, DataTable, LineChart, Meter, Stat} from '../ui';
import {formatChange, formatDay, formatGoalWeight, formatShort, formatWaist, formatWeight, fromKg} from './body-format';
import type {BodySummary, Measurement} from './body-types';

const one = (value: number) => value.toFixed(1).replace('.', ',');

/**
 * Peso (mockup 04 v2): the latest weight first with the trend's change, the goal box (none yet, or
 * the goal meter with what remains and the start), the weight chart with the trend and the dashed
 * goal line, its summary and «Ver datos», then Añadir peso and Editar meta.
 */
export function WeightCard({summary, points, unit, ready, addRef, setRef, editRef, onAdd, onGoal}: {
  summary: BodySummary;
  /** Measurements of the window, oldest first. */
  points: Measurement[];
  unit: Unit;
  ready: boolean;
  addRef: Ref<HTMLButtonElement>;
  setRef: Ref<HTMLButtonElement>;
  editRef: Ref<HTMLButtonElement>;
  onAdd: () => void;
  onGoal: (opener: HTMLElement) => void;
}) {
  const latest = summary.latest!;
  const goal = summary.goal ?? null;
  const trend = summary.trend;
  const goalWeight = goal ? formatGoalWeight(goal.weight_kg, unit) : '';
  const first = points[0];
  const last = points[points.length - 1];
  const trendByDate = new Map((trend || []).map((point) => [point.date, point.weight_kg]));
  const weightSummary = points.length === 0 ? '' : `Peso: ${points.length} ${points.length === 1 ? 'registro' : 'registros'} del ${formatDay(first.date)} al ${formatDay(last.date)}; último ${formatWeight(last.weight_kg, unit)}. ${trend ? `Tendencia: media de ${summary.trend_window_days} días, de ${formatWeight(trend[0].weight_kg, unit)} a ${formatWeight(trend[trend.length - 1].weight_kg, unit)}.` : 'Sin tendencia todavía. Se necesitan al menos 3 registros para mostrar una tendencia.'}`;
  const goalSentence = !goal ? '' : goal.reached ? ` Meta ${goalWeight} alcanzada.` : ` Meta ${goalWeight}: faltan ${formatGoalWeight(goal.remaining_kg ?? 0, unit)}.`;
  return (
    <Card as="section" aria-labelledby="body-weight-title">
      <h3 id="body-weight-title" className="body-eyebrow">Peso</h3>
      <section className="body-hero" aria-label="Último peso">
        <Stat
          size="hero"
          label="Último peso"
          value={formatWeight(latest.weight_kg, unit)}
          change={summary.change_kg === null ? undefined : formatChange(summary.change_kg, unit)}
          caption={`${formatDay(latest.date)}${latest.waist_cm !== null ? ` · Cintura ${formatWaist(latest.waist_cm)}` : ''}`}
        />
        <p className="body-muted body-small">
          {summary.change_kg === null || summary.trend_window_days === null ? 'Sin cambio todavía' : `Cambio de la tendencia en 90 días · media de ${summary.trend_window_days} días`}
        </p>
      </section>
      <div className="body-goal">
        {goal ? (
          <>
            <Meter goal label={`Meta ${goalWeight}`} value={goal.reached ? 1 : (goal.progress ?? 0)} max={1} valueText={goal.reached ? 'Meta alcanzada' : `Faltan ${formatGoalWeight(goal.remaining_kg ?? 0, unit)}`} />
            {!goal.reached && (
              <p className="body-goal-row body-small">
                <span>Partida {formatGoalWeight(goal.start_kg, unit)} · {formatShort(goal.set_on)}</span>
                <span>{Math.round((goal.progress ?? 0) * 100)} %</span>
              </p>
            )}
          </>
        ) : (
          <p className="body-goal-row">
            <span className="body-muted body-small">Sin meta de peso</span>
            <Button variant="tertiary" ref={setRef} disabled={!ready} onClick={(event) => onGoal(event.currentTarget)}>Fijar meta</Button>
          </p>
        )}
      </div>
      {points.length === 0 ? (
        <p>Sin registros en los últimos 90 días.</p>
      ) : (
        <>
          <LineChart
            points={points.map((point) => ({date: point.date, value: fromKg(point.weight_kg, unit)}))}
            trend={trend && trend.map((point) => ({date: point.date, value: fromKg(point.weight_kg, unit)}))}
            goal={goal ? {value: fromKg(goal.weight_kg, unit), label: `Meta ${goalWeight}`} : null}
            label={`Gráfica de peso en ${unit}`}
            describedBy="body-weight-summary"
            format={one}
            unit={unit}
          />
          <p id="body-weight-summary" className="body-muted body-small">{weightSummary}{goalSentence}</p>
          <DataTable
            caption="Datos de la gráfica de peso"
            head={['Fecha', 'Peso', ...(trend ? ['Tendencia'] : [])]}
            rows={[...points].reverse().map((point) => [formatShort(point.date), formatWeight(point.weight_kg, unit), ...(trend ? [trendByDate.has(point.date) ? formatWeight(trendByDate.get(point.date)!, unit) : '—'] : [])])}
          />
        </>
      )}
      <div className="body-actions">
        <Button variant="primary" ref={addRef} disabled={!ready} onClick={onAdd}>Añadir peso</Button>
        {goal && <Button ref={editRef} disabled={!ready} onClick={(event) => onGoal(event.currentTarget)}>Editar meta</Button>}
      </div>
    </Card>
  );
}
