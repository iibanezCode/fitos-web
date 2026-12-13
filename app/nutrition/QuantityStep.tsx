'use client';
import { useState } from 'react';
import { Button, Callout, NumberField, Select } from '../ui';
import { formatDecimal, parseDecimal } from '../shared/decimal';
import { nutrition, NutritionError, nutritionMessage } from './api';
import { FoodAttribution, offUrl } from './FoodAttribution';
import { kcal, macro } from './format';
import { previewEntry } from './preview';
import type { Food, MealLabel, SavedEntry } from './types';

export function QuantityStep({ food, meals, initialMeal, date, onSaved, onFuture, onReload, initialQuantity, initialUnit }: { food: Food; meals: MealLabel[]; initialMeal?: string; date: string; onSaved: (entry: SavedEntry) => void; onFuture: () => void; onReload: () => void; initialQuantity?: number; initialUnit?: 'g' | 'ml' | 'serving' }) {
  const [unit, setUnit] = useState(initialUnit || food.basis), [quantity, setQuantity] = useState(formatDecimal(initialQuantity ?? 100)), [meal, setMeal] = useState(initialMeal && meals.some(m => m.id === initialMeal) ? initialMeal : meals[0]?.id || ''), [error, setError] = useState(''), [fieldError, setFieldError] = useState(false), [busy, setBusy] = useState(false);
  const amount = parseDecimal(quantity) ?? NaN, preview = previewEntry(food, amount, unit);
  async function save() {
    setBusy(true); setError(''); setFieldError(false);
    try { const entry = await nutrition.createEntry({ date, meal_id: meal, food_id: food.id, quantity: amount, unit }); onSaved(entry); }
    catch (cause) { if (cause instanceof NutritionError && cause.code === 'future_date') onFuture(); else if (cause instanceof NutritionError && cause.code === 'invalid_quantity') setFieldError(true); else if (cause instanceof NutritionError && cause.status === 404) setError('Ese alimento o comida ya no existe'); else setError(nutritionMessage(cause)); }
    finally { setBusy(false); }
  }
  return <section className="nutrition-form"><h2>Cantidad y comida</h2><p>{food.name}</p>{food.source === 'off' && <FoodAttribution href={offUrl(food.barcode)} />}
    <div className="nutrition-fields">
      <NumberField label="Cantidad" value={quantity} aria-invalid={fieldError} error={fieldError ? 'Cantidad no válida' : undefined} onChange={setQuantity} />
      <Select label="Unidad" value={unit} onChange={event => { setUnit(event.target.value as 'g' | 'ml'); setQuantity(event.target.value === 'serving' ? '1' : '100'); }}><option value={food.basis}>{food.basis}</option>{food.serving_size !== null && <option value="serving">ración</option>}</Select>
      <Select label="Comida" value={meal} onChange={event => setMeal(event.target.value)}>{meals.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</Select>
    </div>
    <p className="nutrition-preview">Vista previa: {preview ? `${kcal(preview.kcal)} kcal · P ${macro(preview.protein)} g · C ${macro(preview.carbs)} g · G ${macro(preview.fat)} g` : 'Introduce una cantidad válida'}</p>
    {error && <Callout tone="error" alert title={error} actions={error === 'Ese alimento o comida ya no existe' ? <Button onClick={onReload}>Volver a cargar</Button> : undefined} />}
    <Button variant="primary" disabled={busy || !meal || !preview} onClick={save}>Guardar en el día</Button>
  </section>;
}
