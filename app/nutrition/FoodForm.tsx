'use client';
import { useState } from 'react';
import { Button, Callout, Field, NumberField, Select } from '../ui';
import { parseDecimal } from '../shared/decimal';
import { nutrition, NutritionError, nutritionMessage } from './api';
import type { Food } from './types';

const required = ['kcal', 'protein', 'carbs', 'fat'] as const;
const LABEL: Record<string, string> = { kcal: 'kcal por 100', protein: 'Proteína por 100', carbs: 'Carbohidratos por 100', fat: 'Grasa por 100', fiber: 'Fibra por 100 (opcional)', serving_size: 'Tamaño de ración (opcional)' };

export function FoodForm({ onCreated }: { onCreated: (food: Food) => void }) {
  const [values, setValues] = useState<Record<string, string>>({ name: '', basis: 'g', kcal: '', protein: '', carbs: '', fat: '', fiber: '', serving_size: '' }), [fields, setFields] = useState<string[]>([]), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const change = (key: string, value: string) => setValues(old => ({ ...old, [key]: value }));
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setFields([]); setError('');
    const missing = required.filter(key => values[key] === ''), unreadable = [...required, 'fiber', 'serving_size'].filter(key => values[key] !== '' && parseDecimal(values[key]) === null), flagged = [...missing, ...unreadable];
    if (flagged.length) { setFields(flagged); return; }
    const n = (key: string) => parseDecimal(values[key]) as number;
    setBusy(true);
    try { const data = { name: values.name, basis: values.basis as 'g' | 'ml', kcal: n('kcal'), protein: n('protein'), carbs: n('carbs'), fat: n('fat'), ...(values.fiber === '' ? {} : { fiber: n('fiber') }), ...(values.serving_size === '' ? {} : { serving_size: n('serving_size') }) }; onCreated(await nutrition.createFood(data)); }
    catch (cause) { if (cause instanceof NutritionError && cause.status === 422 && cause.fields.length) setFields(cause.fields); else setError(nutritionMessage(cause)); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="nutrition-form"><h2>Crear alimento manual</h2>
    <div className="nutrition-fields">
      <Field label="Nombre" value={values.name} onChange={event => change('name', event.target.value)} aria-invalid={fields.includes('name')} error={fields.includes('name') ? 'Revisa el nombre' : undefined} />
      <Select label="Base" value={values.basis} onChange={event => change('basis', event.target.value)}><option value="g">g</option><option value="ml">ml</option></Select>
      {[...required, 'fiber', 'serving_size'].map(key => <NumberField key={key} label={LABEL[key]} value={values[key]} onChange={text => change(key, text)} aria-invalid={fields.includes(key)} error={fields.includes(key) && !(values[key].trim() !== '' && parseDecimal(values[key]) === null) ? 'Revisa este valor' : undefined} />)}
    </div>
    {error && <Callout tone="error" alert title={error} />}
    <Button type="submit" variant="primary" disabled={busy}>Crear alimento</Button>
  </form>;
}
