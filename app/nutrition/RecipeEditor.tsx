'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button, Callout, Card, Field, NumberField, Select, Skeleton} from '../ui';
import { formatDecimal, parseDecimal } from '../shared/decimal';
import { nutrition, NutritionError, nutritionMessage } from './api';
import { kcal, macro } from './format';
import { eligibleFood, recipePreview, recipeProblems, type DraftIngredient } from './recipePreview';
import type { Food, RecipeUnit } from './types';
import './nutrition.css';

export const OFF_RECIPE_NOTE = 'Los alimentos de Open Food Facts no se pueden usar en recetas; crea un alimento manual con sus valores';
type Step = 'datos' | 'ingredientes' | 'revision';
type Ingredient = { food: Food; quantity: string; unit: RecipeUnit };
const unitLabel = (value: string, amount?: number | null) => value === 'serving' ? (amount === 1 ? 'ración' : 'raciones') : value;

export function RecipeEditor({ recipeId }: { recipeId?: string }) {
  const router = useRouter();
  const [name, setName] = useState(''), [servings, setServings] = useState('2'), [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [foods, setFoods] = useState<Food[]>([]), [hasOff, setHasOff] = useState(false), [query, setQuery] = useState(''), [step, setStep] = useState<Step>('datos');
  const [loading, setLoading] = useState(true), [loadingError, setLoadingError] = useState<unknown>(null), [error, setError] = useState(''), [fields, setFields] = useState<string[]>([]), [saving, setSaving] = useState(false), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true; setLoading(true); setLoadingError(null);
    Promise.all([nutrition.foods(), recipeId ? nutrition.recipe(recipeId) : Promise.resolve(null)]).then(([foodList, recipe]) => {
      if (!active) return;
      const eligible = foodList.filter(eligibleFood);
      setFoods(eligible); setHasOff(foodList.some(food => food.source === 'off'));
      if (recipe) {
        setName(recipe.name); setServings(formatDecimal(recipe.servings));
        setIngredients(recipe.ingredients.flatMap(item => { const food = eligible.find(candidate => candidate.id === item.food_id); return food ? [{ food, quantity: formatDecimal(item.quantity), unit: item.unit }] : []; }));
      }
      setLoading(false);
    }, cause => { if (active) { setLoadingError(cause); setLoading(false); } });
    return () => { active = false; };
  }, [recipeId, attempt]);
  const draft: DraftIngredient[] = ingredients.map(item => ({ food: item.food, quantity: parseDecimal(item.quantity) ?? NaN, unit: item.unit }));
  const servingsNumber = parseDecimal(servings) ?? NaN, problems = recipeProblems(name, servingsNumber, draft), preview = recipePreview(draft, servingsNumber);
  const stepOneReady = !problems.includes('name') && !problems.includes('servings');
  const ingredientsReady = !problems.includes('ingredients') && !problems.includes('quantity') && !problems.includes('unit');
  const available = foods.filter(food => !ingredients.some(item => item.food.id === food.id) && food.name.toLowerCase().includes(query.trim().toLowerCase()));
  function update(foodId: string, key: 'quantity' | 'unit', value: string) {
    setFields(old => old.filter(field => field !== key));
    setIngredients(old => old.map(item => item.food.id === foodId ? { ...item, [key]: value } : item));
  }
  function add(food: Food) { if (ingredients.some(item => item.food.id === food.id) || ingredients.length >= 30) return; setIngredients(old => [...old, { food, quantity: '100', unit: food.basis }]); setQuery(''); }
  function remove(foodId: string) { setIngredients(old => old.filter(item => item.food.id !== foodId)); }
  async function save() {
    const body = { name: name.trim(), servings: servingsNumber, ingredients: ingredients.map(item => ({ food_id: item.food.id, quantity: parseDecimal(item.quantity) ?? NaN, unit: item.unit })) };
    setSaving(true); setError(''); setFields([]);
    try { const recipe = recipeId ? await nutrition.updateRecipe(recipeId, body) : await nutrition.createRecipe(body); router.push(`/app/nutricion/recetas/${recipe.id}`); }
    catch (cause) {
      if (cause instanceof NutritionError && cause.status === 422) {
        const next = cause.fields.length ? cause.fields : cause.code === 'name_taken' ? ['name'] : [];
        setFields(next);
        if (next.includes('name') || next.includes('servings')) setStep('datos'); else if (next.some(field => field === 'ingredients' || field === 'quantity' || field === 'unit')) setStep('ingredientes');
        setError(next.length ? 'Revisa los campos marcados. No se ha guardado nada.' : 'No se ha podido guardar la receta. Revisa los datos e inténtalo de nuevo.');
      } else if (cause instanceof NutritionError && cause.status === 404) setError('Ese alimento ya no está disponible. Vuelve a cargar la receta.');
      else setError(nutritionMessage(cause));
    } finally { setSaving(false); }
  }
  if (loading) return <section className="nutrition-recipe-editor" aria-label="Editor de receta"><Skeleton variant="card" label="Cargando receta…"/></section>;
  if (loadingError) {
    const unauthorized = loadingError instanceof NutritionError && loadingError.status === 401;
    return <section className="nutrition-recipe-editor" aria-label="Editor de receta"><Callout tone="error" alert title={recipeId ? nutritionMessage(loadingError) : 'No se han podido cargar los alimentos. Inténtalo de nuevo.'} actions={unauthorized ? undefined : <Button onClick={() => setAttempt(value => value + 1)}>Volver a cargar</Button>} /></section>;
  }
  const errorBlock = error && <Callout tone="error" alert title={error} />;
  const previewBlock = preview && <Card as="section" aria-label="Vista previa de la receta">
    <h3>Vista previa</h3>
    <p className="nutrition-recipe-values">Lote: <strong>{kcal(preview.batch.kcal)} kcal</strong> · P {macro(preview.batch.protein)} g · C {macro(preview.batch.carbs)} g · G {macro(preview.batch.fat)} g{preview.batch.fiber !== null && ` · Fibra ${macro(preview.batch.fiber)} g${preview.batch.fiber_partial ? ' parcial' : ''}`}</p>
    <p className="nutrition-recipe-values">Por ración: <strong>{kcal(preview.perServing.kcal)} kcal</strong> · P {macro(preview.perServing.protein)} g · C {macro(preview.perServing.carbs)} g · G {macro(preview.perServing.fat)} g{preview.perServing.fiber !== null && ` · Fibra ${macro(preview.perServing.fiber)} g${preview.perServing.fiber_partial ? ' parcial' : ''}`}</p>
  </Card>;
  return <section className="nutrition-recipe-editor" aria-label="Editor de receta">
    <h2>{recipeId ? 'Editar receta' : 'Nueva receta'}</h2>
    <ol className="nutrition-recipe-steps" aria-label="Pasos de la receta">
      <li className="nutrition-recipe-step" aria-current={step === 'datos' ? 'step' : undefined}>1. Nombre y raciones</li>
      <li className="nutrition-recipe-step" aria-current={step === 'ingredientes' ? 'step' : undefined}>2. Ingredientes</li>
      <li className="nutrition-recipe-step" aria-current={step === 'revision' ? 'step' : undefined}>3. Revisión</li>
    </ol>
    {step === 'datos' && <section className="nutrition-recipe-step-panel" aria-label="Nombre y raciones">
      <Field label="Nombre" value={name} aria-invalid={fields.includes('name')} error={fields.includes('name') ? 'Revisa el nombre' : undefined} onChange={event => { setName(event.target.value); setFields(old => old.filter(field => field !== 'name')); }} />
      <NumberField label="Raciones" value={servings} aria-invalid={fields.includes('servings')} error={fields.includes('servings') ? 'Las raciones deben estar entre 0 y 100' : undefined} onChange={text => { setServings(text); setFields(old => old.filter(field => field !== 'servings')); }} />
      {errorBlock}
      <div className="nutrition-recipe-actions"><Button variant="primary" disabled={!stepOneReady} onClick={() => setStep('ingredientes')}>Continuar</Button></div>
    </section>}
    {step === 'ingredientes' && <section className="nutrition-recipe-step-panel" aria-label="Ingredientes">
      <Field type="search" label="Buscar ingrediente" value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar entre tus alimentos" />
      {hasOff && <p className="nutrition-muted nutrition-recipe-off-note">{OFF_RECIPE_NOTE}</p>}
      {available.length === 0 ? <p className="nutrition-muted">No hay más alimentos disponibles</p> : <div className="nutrition-recipe-food-results"><Card as="ul">{available.map(food => <li key={food.id}><div><strong>{food.name}</strong><span className="nutrition-muted">{kcal(food.kcal)} kcal / 100 {food.basis}</span></div><Button disabled={ingredients.length >= 30} onClick={() => add(food)}>Añadir {food.name}</Button></li>)}</Card></div>}
      {ingredients.length === 0 ? <p>Añade al menos un ingrediente</p> : <Card as="ul">{ingredients.map(item => <li key={item.food.id} className="nutrition-recipe-ingredient"><strong>{item.food.name}</strong><NumberField label={`Cantidad de ${item.food.name}`} value={item.quantity} aria-invalid={fields.includes('quantity')} onChange={text => update(item.food.id, 'quantity', text)} /><Select label={`Unidad de ${item.food.name}`} value={item.unit} aria-invalid={fields.includes('unit')} onChange={event => update(item.food.id, 'unit', event.target.value)}><option value={item.food.basis}>{item.food.basis}</option>{item.food.serving_size !== null && <option value="serving">ración</option>}</Select><Button variant="tertiary" onClick={() => remove(item.food.id)}>Quitar {item.food.name}</Button></li>)}</Card>}
      {errorBlock}
      {previewBlock}
      <div className="nutrition-recipe-actions"><Button onClick={() => setStep('datos')}>Atrás</Button><Button variant="primary" disabled={!ingredientsReady} onClick={() => setStep('revision')}>Continuar</Button></div>
    </section>}
    {step === 'revision' && <section className="nutrition-recipe-step-panel" aria-label="Revisión">
      <p><strong>{name.trim() || 'Sin nombre'}</strong> · {macro(servingsNumber)} raciones</p>
      <Card as="ul">{ingredients.map(item => <li key={item.food.id} className="nutrition-recipe-summary-item"><span>{item.food.name}</span><span>{macro(parseDecimal(item.quantity) ?? 0)} {unitLabel(item.unit, parseDecimal(item.quantity))}</span></li>)}</Card>
      {previewBlock}
      {errorBlock}
      <div className="nutrition-recipe-actions"><Button onClick={() => setStep('ingredientes')}>Atrás</Button><Button variant="primary" disabled={problems.length > 0 || saving} onClick={() => void save()}>{saving ? 'Guardando…' : 'Guardar receta'}</Button></div>
    </section>}
  </section>;
}
