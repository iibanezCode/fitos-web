'use client';
import { Utensils } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Callout, Card, Field, ListRow, EmptyState } from '../ui';
import { nutrition, NutritionError, nutritionMessage } from './api';
import { FoodDetail } from './FoodDetail';
import { kcal } from './format';
import type { Food } from './types';

export function FoodSearch({ onChoose }: { onChoose: (food: Food) => void }) {
  const [q, setQ] = useState(''), [foods, setFoods] = useState<Food[]>([]), [loading, setLoading] = useState(true), [error, setError] = useState(''), [retry, setRetry] = useState(0);
  const [confirm, setConfirm] = useState<string | null>(null), [actionError, setActionError] = useState(''), [deleting, setDeleting] = useState(false), [detail, setDetail] = useState<Food | null>(null);
  useEffect(() => { let active = true; setLoading(true); setError(''); const timer = setTimeout(() => { nutrition.foods(q).then(items => { if (active) { setFoods(items); setLoading(false); } }, cause => { if (active) { setError(nutritionMessage(cause)); setLoading(false); } }); }, 250); return () => { active = false; clearTimeout(timer); }; }, [q, retry]);
  async function remove(food: Food) {
    setDeleting(true); setActionError('');
    try { await nutrition.deleteFood(food.id); setFoods(items => items.filter(item => item.id !== food.id)); setConfirm(null); }
    catch (cause) { if (cause instanceof NutritionError && cause.status === 409 && cause.code === 'food_in_recipe' && cause.recipes.length) setActionError(`No puedes eliminar ${food.name}: lo usan las recetas ${cause.recipes.join(' y ')}.`); else setActionError(`No se ha podido eliminar ${food.name}. Inténtalo de nuevo.`); }
    finally { setDeleting(false); }
  }
  if (detail) return <FoodDetail food={detail} onBack={() => setDetail(null)} onChoose={onChoose} />;
  return <section className="nutrition-food-search">
    <Field type="search" label="Buscar alimento" value={q} onChange={event => setQ(event.target.value)} placeholder="Buscar por nombre" />
    {actionError && <Callout tone="error" alert title={actionError} />}
    {loading ? <p role="status">Buscando alimentos…</p>
      : error ? <Callout tone="error" alert title={error} actions={<Button onClick={() => setRetry(n => n + 1)}>Reintentar búsqueda</Button>} />
        : foods.length === 0 ? <EmptyState icon={Utensils} title="No hay resultados todavía" />
          : <Card as="ul">{foods.map(food => <ListRow key={food.id} title={<strong>{food.name}</strong>} detail={`${kcal(food.kcal)} kcal / 100 ${food.basis}`} action={<span className="nutrition-food-actions">
            <Button onClick={() => onChoose(food)}>Elegir alimento</Button>
            <Button onClick={() => setDetail(food)} aria-label={`Ver detalle de ${food.name}`}>Ver detalle</Button>
            {confirm === food.id ? <><span>¿Eliminar {food.name}?</span><Button variant="danger" disabled={deleting} onClick={() => void remove(food)}>Confirmar eliminación</Button><Button disabled={deleting} onClick={() => setConfirm(null)}>Cancelar</Button></> : <Button variant="danger" onClick={() => setConfirm(food.id)}>Eliminar</Button>}
          </span>} />)}</Card>}
  </section>;
}
