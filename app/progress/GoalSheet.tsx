'use client';
import {useState, type FormEvent} from 'react';
import type {Unit} from '../account/api';
import {Button, Callout, NumberField, Sheet} from '../ui';
import {BodyError, bodyApi, bodyMessage} from './body-api';
import {formatGoalWeight, formatShort, inputWeight, parseWeightInput} from './body-format';
import type {WeightGoal} from './body-types';

export type GoalOutcome = 'saved' | 'removed' | 'missing';
const CODE: Record<string, string> = {required: 'Obligatorio', range: 'Fuera del rango permitido', decimals: 'Usa como máximo un decimal'};

/**
 * The weight goal (BDY-R04, mockup 04 v2): set, change or remove it in the member's unit; kg is
 * sent. The start is the latest weight when there was no goal and is kept on a change. The sheet
 * is busy while the request runs; the caller reloads the summary and moves the focus on `onDone`.
 */
export function GoalSheet({unit, latestKg, goal, opener, onClose, onDone}: {unit: Unit; latestKg: number; goal: WeightGoal | null; opener: HTMLElement | null; onClose: () => void; onDone: (outcome: GoalOutcome) => void}) {
  const [text, setText] = useState(goal ? inputWeight(goal.weight_kg, unit) : '');
  const [error, setError] = useState<string | undefined>();
  const [failure, setFailure] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  function failed(cause: unknown) {
    if (cause instanceof BodyError && cause.code === 'no_measurements') return onDone('missing');
    if (cause instanceof BodyError && cause.code === 'invalid_goal' && cause.fields.length) setError(CODE[cause.fields[0].code] ?? 'Valor no válido');
    else setFailure(cause);
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const typed = parseWeightInput(text, unit);
    setError(typed.error);
    setFailure(null);
    if (typed.kg === undefined) return;
    setBusy(true);
    try {
      await bodyApi.setGoal(typed.kg);
      setBusy(false);
      onDone('saved');
    } catch (cause) {
      setBusy(false);
      failed(cause);
    }
  }
  async function remove() {
    if (busy) return;
    setBusy(true);
    setRemoving(true);
    setFailure(null);
    try {
      await bodyApi.removeGoal();
      setBusy(false);
      setRemoving(false);
      onDone('removed');
    } catch (cause) {
      setBusy(false);
      setRemoving(false);
      failed(cause);
    }
  }
  const hint = goal
    ? `Partida: ${formatGoalWeight(goal.start_kg, unit)} (${formatShort(goal.set_on)}). Se mantiene al cambiar la meta; al quitarla y fijar otra, la partida es tu último peso.`
    : `Último peso: ${formatGoalWeight(latestKg, unit)}. Se guarda como partida para medir lo que falta.`;
  return (
    <Sheet
      title="Meta de peso"
      busy={busy}
      opener={opener}
      onClose={onClose}
      onSubmit={save}
      actions={
        <>
          <Button disabled={busy} onClick={onClose}>Cancelar</Button>
          {goal && <Button variant="danger" busy={removing} disabled={busy && !removing} onClick={remove}>Quitar meta</Button>}
          <Button type="submit" variant="primary" disabled={busy}>{busy && !removing ? 'Guardando…' : 'Guardar meta'}</Button>
        </>
      }
    >
      <NumberField label="Meta" unit={unit} data-autofocus value={text} onChange={setText} hint={hint} error={error} />
      {failure !== null && <Callout tone="error" alert title={bodyMessage(failure)} />}
    </Sheet>
  );
}
