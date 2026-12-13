'use client';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Button, Callout, Card, Field, IconButton, PageHeader, Skeleton} from '../ui';
import { nutrition, NutritionError, nutritionMessage } from './api';
import type { MealLabel } from './types';
import './nutrition.css';

export function LabelManager() {
  const [labels, setLabels] = useState<MealLabel[]>([]), [loading, setLoading] = useState(true), [error, setError] = useState(''), [name, setName] = useState(''), [editing, setEditing] = useState<string | null>(null), [draft, setDraft] = useState('');
  const load = useCallback(async () => { setLoading(true); try { setLabels(await nutrition.meals()); setError(''); } catch (cause) { setError(nutritionMessage(cause)); } finally { setLoading(false); } }, []);
  useEffect(() => { void load(); }, [load]);
  async function add() { try { const item = await nutrition.createMeal(name); setLabels(old => [...old, item]); setName(''); setError(''); } catch (cause) { setError(cause instanceof NutritionError && cause.code === 'max_labels' ? 'Puedes tener como máximo 8 comidas' : nutritionMessage(cause)); } }
  async function update(id: string, data: { name?: string; position?: number }) { try { setLabels(await nutrition.updateMeal(id, data)); setEditing(null); setError(''); } catch (cause) { if (cause instanceof NutritionError && cause.status === 404) await load(); else setError(nutritionMessage(cause)); } }
  async function remove(id: string) { try { await nutrition.deleteMeal(id); setLabels(old => old.filter(item => item.id !== id)); setError(''); } catch (cause) { if (cause instanceof NutritionError && cause.code === 'label_has_entries') setError('Esta comida tiene registros. Mueve o elimina sus registros para poder borrarla.'); else if (cause instanceof NutritionError && cause.status === 404) await load(); else setError(nutritionMessage(cause)); } }
  return <section className="nutrition-labels"><PageHeader title="Gestionar comidas" />{loading ? <Skeleton variant="list" label="Cargando comidas…"/> : <>
    <Card as="ol">{labels.map((item, index) => <li key={item.id} className="nutrition-label">
      {editing === item.id ? <div className="nutrition-label-edit"><Field label={`Nuevo nombre de ${item.name}`} value={draft} onChange={event => setDraft(event.target.value)} /><Button variant="primary" onClick={() => update(item.id, { name: draft })}>Guardar</Button><Button onClick={() => setEditing(null)}>Cancelar</Button></div>
        : <><strong>{item.name}</strong><Button onClick={() => { setEditing(item.id); setDraft(item.name); }}>Renombrar</Button></>}
      <span className="nutrition-label-actions">
        <IconButton variant="quiet" label={`Subir ${item.name}`} icon={<ArrowUp />} disabled={index === 0} onClick={() => update(item.id, { position: labels[index - 1].position })} />
        <IconButton variant="quiet" label={`Bajar ${item.name}`} icon={<ArrowDown />} disabled={index === labels.length - 1} onClick={() => update(item.id, { position: labels[index + 1].position })} />
        <Button variant="danger" aria-label={`Eliminar ${item.name}`} onClick={() => remove(item.id)}>Eliminar</Button>
      </span>
    </li>)}</Card>
    {labels.length < 8 ? <div className="nutrition-form nutrition-label-add"><Field label="Nueva comida" value={name} onChange={event => setName(event.target.value)} /><Button onClick={add}>Añadir comida</Button></div> : <p>Puedes tener como máximo 8 comidas</p>}
    {error && <Callout tone="error" alert title={error} />}
  </>}</section>;
}
