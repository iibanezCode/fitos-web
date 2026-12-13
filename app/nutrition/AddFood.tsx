'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useProfile } from '../account/ProfileProvider';
import { assistant, actionMessage } from '../assistant/api';
import type { MealAction } from '../assistant/types';
import { Button, Callout, Card, Segmented, Tabs, PageHeader, Skeleton} from '../ui';
import { todayIn } from './date';
import { nutrition, nutritionMessage } from './api';
import { FoodSearch } from './FoodSearch';
import { OffSearch } from './OffSearch';
import { OffProductDetail } from './OffProductDetail';
import { OffCopyForm } from './OffCopyForm';
import { FoodDetail } from './FoodDetail';
import type { OffProduct } from './off';
import { FoodForm } from './FoodForm';
import { QuantityStep } from './QuantityStep';
import { QuickEntry } from './QuickEntry';
import type { Food, MealLabel, SavedEntry } from './types';
import './nutrition.css';

type Proposed = MealAction['payload']['entries'][number];
type QueueItem = { proposed: Proposed; food: Food };
type Match = { index: number; id: string; name: string };
type Mode = 'search' | 'manual' | 'quick' | 'quantity';
type Source = 'mine' | 'off';

/** The ways to log: one segmented control (OFF-R08); choosing a quantity belongs to «Buscar alimento». */
const MODES = [
  { value: 'search', label: 'Buscar alimento' },
  { value: 'manual', label: 'Crear alimento manual' },
  { value: 'quick', label: 'Entrada rápida' },
];

export function AddFood({ selectedDate, initialMeal, actionId }: { selectedDate?: string; initialMeal?: string; actionId?: string }) {
  const profile = useProfile(), zone = profile.profile?.timezone || 'Europe/Madrid', router = useRouter();
  const [meals, setMeals] = useState<MealLabel[]>([]), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>('search'), [food, setFood] = useState<Food | null>(null);
  const [tab, setTab] = useState<Source>('mine'), [offProduct, setOffProduct] = useState<OffProduct | null>(null);
  const [offStep, setOffStep] = useState<'detail' | 'form' | 'saved' | 'copy'>('detail'), [offFood, setOffFood] = useState<Food | null>(null), [offNotice, setOffNotice] = useState('');
  const [future, setFuture] = useState(false), [attempt, setAttempt] = useState(0);
  const [action, setAction] = useState<MealAction | null>(null), [queue, setQueue] = useState<QueueItem[]>([]), [index, setIndex] = useState(0);
  const [matches, setMatches] = useState<Match[]>([]), [confirmed, setConfirmed] = useState<number[]>([]), [savedIds, setSavedIds] = useState<string[]>([]);
  const [unmatched, setUnmatched] = useState<string[]>([]), [notice, setNotice] = useState(''), [acceptPending, setAcceptPending] = useState(false);
  const date = action?.payload.date || selectedDate || todayIn(zone), meal = action?.payload.meal_id || initialMeal;
  useEffect(() => { setFuture(date > todayIn(zone)); }, [date, zone]);
  useEffect(() => {
    let active = true; setLoading(true);
    Promise.all([nutrition.meals(), actionId ? assistant.getAction(actionId) : Promise.resolve(null)]).then(async ([labels, result]) => {
      if (!active) return; setMeals(labels); setError('');
      if (actionId) {
        if (!result || result.type !== 'log_meal') { setError('Esta acción no es una propuesta de comida válida.'); setLoading(false); return; }
        setAction(result);
        if (result.status === 'pending') {
          try {
            const [foods, day] = await Promise.all([nutrition.foods(), nutrition.day(result.payload.date)]);
            if (!active) return;
            const valid: QueueItem[] = [], missing: string[] = [...result.payload.unmatched], matchesFound: Match[] = [], used = new Set<string>();
            for (const proposed of result.payload.entries) {
              const found = foods.find(item => item.id === proposed.food_id);
              if (!found || (proposed.unit !== found.basis && (proposed.unit !== 'serving' || found.serving_size === null))) { missing.push(proposed.name); continue; }
              const position = valid.length; valid.push({ proposed, food: found });
              const logged = day.meals.find(item => item.meal_id === result.payload.meal_id)?.entries.find(item => !used.has(item.id) && item.name === proposed.name && item.quantity === proposed.quantity && item.unit === proposed.unit);
              if (logged) { used.add(logged.id); matchesFound.push({ index: position, id: logged.id, name: logged.name }); }
            }
            setQueue(valid); setUnmatched(missing); setMatches(matchesFound); setConfirmed([]); setIndex(0); setSavedIds([]); setNotice(''); setAcceptPending(false);
          } catch { if (active) setError('No se pudo comprobar el día ni los alimentos. Vuelve a cargar antes de guardar.'); }
        }
      }
      setLoading(false);
    }, cause => { if (active) { setError(actionId ? actionMessage(cause) : nutritionMessage(cause)); setLoading(false); } });
    return () => { active = false; };
  }, [actionId, attempt]);
  const saved = () => router.push(`/app/nutricion?fecha=${date}`);
  const choose = (item: Food) => { setFood(item); setMode('quantity'); };
  const openOff = (product: OffProduct | null) => { setOffProduct(product); setOffStep('detail'); setOffFood(null); setOffNotice(''); };
  const logOff = (item: Food) => { openOff(null); choose(item); };
  const viewCopy = async (id: string) => { setOffNotice(''); try { const found = (await nutrition.foods()).find(item => item.id === id); if (found) { setOffFood(found); setOffStep('copy'); } else { setOffNotice('Esa copia ya no existe. Puedes guardar el producto de nuevo.'); setOffProduct(old => old && { ...old, saved_food_id: null }); setOffStep('detail'); } } catch (cause) { setOffNotice(nutritionMessage(cause)); } };
  const accept = async (id: string) => { if (!action) return; setAcceptPending(true); setNotice(''); try { await assistant.acceptAction(action.id, id); setAction({ ...action, status: 'accepted' }); setNotice('Propuesta guardada.'); } catch { try { const current = await assistant.getAction(action.id); if (current.type === 'log_meal') setAction(current); if (current.status === 'pending') setNotice('La comida está guardada. Reintenta solo la notificación.'); } catch { setNotice('La comida está guardada. No se pudo comprobar la acción.'); } } finally { setAcceptPending(false); } };
  const nextUnconfirmed = (from: number, done: number[]) => { let next = from; while (next < queue.length && done.includes(next)) next++; return next; };
  const onActionSaved = (entry: SavedEntry) => { const ids = [...savedIds, entry.id], next = nextUnconfirmed(index + 1, confirmed); setSavedIds(ids); setIndex(next); if (next >= queue.length) void accept(entry.id); else setNotice('Entrada guardada. Continúa con la siguiente; si sales, revisa el día antes de repetir.'); };
  const outstanding = matches.filter(item => !confirmed.includes(item.index));
  const current = queue[index];
  const offPanel = <><div hidden={offProduct !== null}><OffSearch onOpen={openOff} onManual={() => setMode('manual')} /></div>{offProduct && (offStep === 'copy' && offFood ? <FoodDetail food={offFood} onBack={() => setOffStep('detail')} onChoose={logOff} />
    : offStep === 'saved' && offFood ? <Card as="section" aria-label="Copia guardada"><h2>Copia guardada</h2><p>{offFood.name}</p><div className="nutrition-food-actions"><Button variant="primary" onClick={() => logOff(offFood)}>Añadir al día</Button><Button onClick={() => setOffStep('copy')}>Ver mi copia</Button></div></Card>
      : offStep === 'form' ? <OffCopyForm product={offProduct} onSaved={item => { setOffFood(item); setOffStep('saved'); setOffProduct(old => old && { ...old, saved_food_id: item.id }); }} onExists={id => void viewCopy(id)} onBack={() => setOffStep('detail')} />
        : <>{offNotice && <Callout tone="error" alert title={offNotice} />}<OffProductDetail product={offProduct} onBack={() => openOff(null)} onLog={logOff} onCorrect={() => setOffStep('form')} onViewCopy={id => void viewCopy(id)} /></>)}</>;
  return <section className="nutrition-add"><PageHeader title="Añadir alimento" /><p className="nutrition-muted">{date}{meal && meals.find(item => item.id === meal) && ` · ${meals.find(item => item.id === meal)?.name}`}</p>
    {future ? <Callout tone="info" title="Día futuro · Solo lectura" /> : loading ? <Skeleton variant="list" label="Cargando comidas…"/> : error ? <Callout tone="error" alert title={error} actions={<Button onClick={() => setAttempt(n => n + 1)}>Volver a cargar</Button>} /> : actionId ? <>
      {action?.status !== 'pending' ? <p role="status">{action?.status === 'accepted' ? 'Esta propuesta ya está guardada.' : 'Esta propuesta está descartada.'}</p> : <>
        <h2>Revisar propuesta de comida</h2>{unmatched.length > 0 && <p>Sin identificar o no disponible: {unmatched.join(', ')}. Añádelos manualmente si lo deseas.</p>}
        {outstanding.length > 0 ? <Callout tone="caution" alert title="Hay entradas que podrían estar guardadas. Confirma cada una antes de continuar para evitar duplicados.">{outstanding.map(item => <div key={item.id} className="nutrition-match"><span>{item.name}</span><Button onClick={() => { const done = [...confirmed, item.index]; setConfirmed(done); setSavedIds(old => [...old, item.id]); if (matches.every(match => done.includes(match.index))) setIndex(nextUnconfirmed(0, done)); }}>Ya está guardada</Button><Button variant="danger" onClick={async () => { await nutrition.deleteEntry(item.id); setMatches(old => old.filter(match => match.id !== item.id)); }}>Eliminar del día</Button></div>)}</Callout>
          : current ? <QuantityStep key={`${action.id}-${index}`} food={current.food} meals={meals} initialMeal={meal} date={date} initialQuantity={current.proposed.quantity} initialUnit={current.proposed.unit} onSaved={onActionSaved} onFuture={() => setFuture(true)} onReload={() => setAttempt(n => n + 1)} />
            : <p role="status">{savedIds.length > 0 ? 'Entradas guardadas.' : 'No hay alimentos disponibles para guardar.'}</p>}
        {queue.length > 0 && index >= queue.length && savedIds.length > 0 && <Button disabled={acceptPending} onClick={() => void accept(savedIds[savedIds.length - 1])}>Reintentar notificación</Button>}
        {notice && <p role="status">{notice}</p>}
      </>}
    </> : <>
      <Segmented label="Modo de registro" options={MODES} value={mode === 'quantity' ? 'search' : mode} onChange={value => setMode(value as Mode)} />
      {mode === 'search' ? <Tabs label="Origen del alimento" value={tab} onChange={id => { setTab(id as Source); if (id === 'mine') openOff(null); }} items={[
        { id: 'mine', label: 'Mis alimentos', content: tab === 'mine' ? <FoodSearch onChoose={choose} /> : null },
        { id: 'off', label: 'Open Food Facts', content: tab === 'off' ? offPanel : null },
      ]} />
        : mode === 'manual' ? <FoodForm onCreated={choose} />
          : mode === 'quick' ? <QuickEntry date={date} meals={meals} initialMeal={meal} onSaved={saved} onFuture={() => setFuture(true)} />
            : food && <QuantityStep food={food} meals={meals} initialMeal={meal} date={date} onSaved={saved} onFuture={() => setFuture(true)} onReload={() => { setMode('search'); setAttempt(n => n + 1); }} />}
    </>}
  </section>;
}
