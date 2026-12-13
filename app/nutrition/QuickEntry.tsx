'use client';
import { useState } from 'react';
import { Button, ButtonLink, Callout, Field, NumberField, Select } from '../ui';
import { parseDecimal } from '../shared/decimal';
import { nutrition, NutritionError, nutritionMessage } from './api';
import type { MealLabel } from './types';

const LABEL: Record<string, string> = { kcal: 'kcal', protein: 'Proteína', carbs: 'Carbohidratos', fat: 'Grasa', fiber: 'Fibra (opcional)' };

export function QuickEntry({ date, meals, initialMeal, onSaved, onFuture }: { date: string; meals: MealLabel[]; initialMeal?: string; onSaved: () => void; onFuture: () => void }) {
  const [values, setValues] = useState<Record<string, string>>({ kcal: '', protein: '', carbs: '', fat: '', fiber: '', label: '' }), [meal, setMeal] = useState(initialMeal && meals.some(m => m.id === initialMeal) ? initialMeal : meals[0]?.id || ''), [fields, setFields] = useState<string[]>([]), [error, setError] = useState(''), [warning, setWarning] = useState(false), [busy, setBusy] = useState(false);
  const change = (key: string, value: string) => setValues(old => ({ ...old, [key]: value }));
  async function save(event: React.FormEvent) {
    event.preventDefault(); setError(''); setFields([]);
    const unreadable = ['kcal', 'protein', 'carbs', 'fat', 'fiber'].filter(key => values[key].trim() !== '' && parseDecimal(values[key]) === null);
    if (unreadable.length) { setFields(unreadable); return; }
    const n = (key: string) => parseDecimal(values[key]) ?? 0;
    setBusy(true);
    try { const result = await nutrition.createQuick({ date, meal_id: meal, kcal: n('kcal'), protein: n('protein'), carbs: n('carbs'), fat: n('fat'), ...(values.fiber.trim() === '' ? {} : { fiber: n('fiber') }), ...(values.label === '' ? {} : { label: values.label }) }); if (result.coherence_warning) setWarning(true); else onSaved(); }
    catch (cause) { if (cause instanceof NutritionError && cause.code === 'future_date') onFuture(); else if (cause instanceof NutritionError && cause.status === 422 && cause.fields.length) setFields(cause.fields); else setError(nutritionMessage(cause)); }
    finally { setBusy(false); }
  }
  if (warning) return <div role="status"><Callout tone="caution" title="Entrada rápida guardada" actions={<ButtonLink href={`/app/nutricion?fecha=${date}`}>Volver al día</ButtonLink>}><p>Las calorías no coinciden con los macros (más de un 20 % de diferencia). Se ha guardado igualmente.</p></Callout></div>;
  return <form onSubmit={save} className="nutrition-form"><h2>Entrada rápida</h2><p className="nutrition-muted">Se identificará como Entrada rápida</p>
    <div className="nutrition-fields">
      <Select label="Comida" value={meal} onChange={event => setMeal(event.target.value)}>{meals.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</Select>
      {['kcal', 'protein', 'carbs', 'fat', 'fiber'].map(key => <NumberField key={key} label={LABEL[key]} value={values[key]} aria-invalid={fields.includes(key)} onChange={text => change(key, text)} error={fields.includes(key) && !(values[key].trim() !== '' && parseDecimal(values[key]) === null) ? 'Revisa este valor' : undefined} />)}
      <Field label="Etiqueta (opcional)" value={values.label} onChange={event => change('label', event.target.value)} />
    </div>
    {error && <Callout tone="error" alert title={error} />}
    <Button type="submit" variant="primary" disabled={busy || !meal}>Registrar entrada rápida</Button>
  </form>;
}
