"use client";
import {exerciseCount} from '../shared/plural';
import {useEffect, useState} from 'react';
import {ButtonLink, Card} from '../ui';
import {sessions} from './api';
import {routines} from '../routines/api';
import type {RoutineSummary} from '../routines/types';
import {StartRoutine} from './StartRoutine';
import {StartFree} from './StartFree';
import {cardioRoute} from './cardio-form';
import {DraftCard} from './DraftBanner';
import type {Draft} from './types';
import './sessions.css';
export function EntrenoHero() {
 const [draft, setDraft] = useState<Draft | null | undefined>(undefined), [items, setItems] = useState<RoutineSummary[] | null | undefined>(undefined);
 useEffect(() => {
  let active = true;
  sessions.draft().then(d => {
   if (!active) return;
   setDraft(d);
   if (d) return;
   routines.list().then(list => {if (active) setItems(list);}, () => {if (active) setItems(null);});
  }, () => {if (active) setDraft(undefined);});
  return () => {active = false;};
 }, []);
 if (draft === undefined) return null;
 if (draft) return <DraftCard draft={draft}/>;
 if (items === undefined) return <p role="status">Preparando tu entreno…</p>;
 const latest = items?.[0];
 // One primary: Empezar with a routine, Crear rutina without one, Entreno libre when the routines did not load.
 return <Card as="section" aria-label="Empezar a entrenar">
  {latest ? <>
   <h2>Tu rutina más reciente: {latest.name}</h2><p>{exerciseCount(latest.exercise_count)} · {latest.last_performed_at ? 'Última sesión ' + new Date(latest.last_performed_at).toLocaleDateString('es-ES') : 'Sin realizar'}</p>
   <div className="session-hero-actions"><StartRoutine id={latest.id} name={latest.name}/><StartFree/><ButtonLink href={cardioRoute}>Registrar cardio</ButtonLink></div>
  </> : <>
   <h2>Empieza a entrenar</h2><p>{items ? 'Aún no tienes rutinas. Crea una o apunta lo que hagas hoy sin rutina.' : 'Apunta lo que hagas hoy sin rutina.'}</p>
   <div className="session-hero-actions">{items && <ButtonLink variant="primary" href="/app/entreno/rutinas/nueva">Crear rutina</ButtonLink>}<StartFree primary={!items}/><ButtonLink href={cardioRoute}>Registrar cardio</ButtonLink></div>
  </>}
 </Card>;
}
