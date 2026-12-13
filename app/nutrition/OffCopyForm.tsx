'use client';
import { useState } from 'react';
import { Button, Callout, Field, NumberField, Select } from '../ui';
import { formatDecimal, parseDecimal } from '../shared/decimal';
import { nutritionMessage } from './api';
import { off, OffError } from './off';
import type { OffOverrides, OffProduct } from './off';
import type { Food } from './types';

const NUM = ['kcal', 'protein', 'carbs', 'fat', 'fiber', 'serving_size'] as const;
const LABEL = { kcal: 'kcal por 100', protein: 'Proteína por 100', carbs: 'Carbohidratos por 100', fat: 'Grasa por 100', fiber: 'Fibra por 100 (opcional)', serving_size: 'Tamaño de ración (opcional)' };
const text = (n: number | null) => n === null ? '' : formatDecimal(n, 1);

export function OffCopyForm({ product, onSaved, onExists, onBack }: { product: OffProduct; onSaved: (food: Food) => void; onExists: (id: string) => void; onBack: () => void }) {
  const [values, setValues] = useState<Record<string, string>>({ name: product.name, basis: product.basis, ...Object.fromEntries(NUM.map(key => [key, text(product[key])])) });
  const [fields, setFields] = useState<string[]>([]), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const change = (key: string, next: string) => setValues(old => ({ ...old, [key]: next }));
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setFields([]); setError('');
    const overrides: Record<string, unknown> = {};
    if (values.name.trim() !== product.name) overrides.name = values.name;
    if (values.basis !== product.basis) overrides.basis = values.basis;
    const unreadable = NUM.filter(key => values[key] !== '' && parseDecimal(values[key]) === null);
    if (unreadable.length) { setFields(unreadable); return; }
    for (const key of NUM) { const parsed = values[key] === '' ? null : parseDecimal(values[key]); if (parsed !== null && parsed !== product[key]) overrides[key] = parsed; }
    setBusy(true);
    try { onSaved(await off.saveCopy(product.code, overrides as OffOverrides)); }
    catch (cause) {
      if (cause instanceof OffError && cause.status === 409 && cause.code === 'food_exists' && cause.id) onExists(cause.id);
      else if (cause instanceof OffError && cause.status === 422 && cause.fields.length) setFields(cause.fields);
      else if (cause instanceof OffError && cause.status === 503) setError('Open Food Facts no está disponible ahora. Inténtalo de nuevo en unos segundos.');
      else if (cause instanceof OffError && cause.status === 404) setError('No hemos encontrado ese producto');
      else setError(cause instanceof OffError ? 'No se ha podido guardar la copia. Inténtalo de nuevo.' : nutritionMessage(cause));
    } finally { setBusy(false); }
  }
  const gap = (key: string) => (product.missing as string[]).includes(key) && values[key] === '';
  const unreadable = (key: string) => parseDecimal(values[key]) === null && values[key] !== '';
  return <form onSubmit={submit} className="nutrition-form" aria-label="Copia del producto"><h2>{product.complete ? 'Corregir y guardar' : 'Completar y guardar'}</h2>
    <div className="nutrition-fields">
      <Field label="Nombre" value={values.name} onChange={event => change('name', event.target.value)} aria-invalid={fields.includes('name')} error={fields.includes('name') ? 'Revisa el nombre' : undefined} />
      <Select label="Base" value={values.basis} onChange={event => change('basis', event.target.value)}><option value="g">g</option><option value="ml">ml</option></Select>
      {NUM.map(key => <NumberField key={key} label={LABEL[key]} value={values[key]} onChange={next => change(key, next)} aria-invalid={gap(key) || fields.includes(key)} error={fields.includes(key) && !unreadable(key) ? 'Revisa este valor' : undefined} hint={!fields.includes(key) && gap(key) ? 'Falta este valor' : undefined} />)}
    </div>
    {error && <Callout tone="error" alert title={error} />}
    <div className="nutrition-food-actions"><Button type="submit" variant="primary" disabled={busy}>Guardar copia</Button><Button variant="tertiary" disabled={busy} onClick={onBack}>Volver</Button></div>
  </form>;
}
