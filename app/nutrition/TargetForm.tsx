'use client';
import { useState } from 'react';
import { Button, Callout, NumberField } from '../ui';
import { formatDecimal, parseDecimal } from '../shared/decimal';
import { NutritionError, targetMessage } from './api';
import type { Target, TargetInput } from './types';

const required = ['kcal', 'protein', 'carbs', 'fat'] as const;
const labels = { kcal: 'kcal', protein: 'Proteína', carbs: 'Carbohidratos', fat: 'Grasa', fiber: 'Fibra (opcional)' };
const initial = (target: Target | null) => ({ kcal: target ? formatDecimal(target.kcal) : '', protein: target ? formatDecimal(target.protein) : '', carbs: target ? formatDecimal(target.carbs) : '', fat: target ? formatDecimal(target.fat) : '', fiber: target && target.fiber !== null ? formatDecimal(target.fiber) : '' });
const num = (text: string) => parseDecimal(text) ?? NaN;

export function TargetForm({ target, onSaved }: { target: Target | null; onSaved: (input: TargetInput) => Promise<void> }) {
  const [values, setValues] = useState(initial(target)), [fields, setFields] = useState<string[]>([]), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const change = (key: string, value: string) => setValues(old => ({ ...old, [key]: value }));
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setFields([]); setError('');
    const invalid: string[] = [];
    for (const key of required) if (values[key].trim() === '' || !Number.isFinite(num(values[key]))) invalid.push(key);
    if (!invalid.includes('kcal') && num(values.kcal) <= 0) invalid.push('kcal');
    for (const key of ['protein', 'carbs', 'fat'] as const) if (!invalid.includes(key) && num(values[key]) < 0) invalid.push(key);
    if (values.fiber.trim() !== '' && (!Number.isFinite(num(values.fiber)) || num(values.fiber) < 0)) invalid.push('fiber');
    if (invalid.length) { setFields(invalid); return; }
    setBusy(true);
    try {
      await onSaved({ kcal: num(values.kcal), protein: num(values.protein), carbs: num(values.carbs), fat: num(values.fat), ...(values.fiber.trim() === '' ? {} : { fiber: num(values.fiber) }) });
    } catch (cause) {
      if (cause instanceof NutritionError && cause.status === 422 && cause.fields.length) setFields(cause.fields);
      else if (cause instanceof NutritionError && cause.status === 422) setError('Revisa los valores del objetivo. No se ha guardado nada.');
      else setError(targetMessage(cause));
    } finally { setBusy(false); }
  }
  return <form className="nutrition-target-form" onSubmit={submit} aria-label="Editar objetivo"><h2>Tu objetivo</h2>
    <div className="nutrition-fields">{(['kcal', 'protein', 'carbs', 'fat', 'fiber'] as const).map(key => <NumberField key={key} label={labels[key]} value={values[key]} onChange={text => change(key, text)} aria-invalid={fields.includes(key)} error={fields.includes(key) && !(values[key].trim() !== '' && parseDecimal(values[key]) === null) ? 'Revisa este valor' : undefined} />)}</div>
    {error && <Callout tone="error" alert title={error} />}
    <Button type="submit" variant="primary" disabled={busy}>Guardar objetivo</Button>
  </form>;
}
