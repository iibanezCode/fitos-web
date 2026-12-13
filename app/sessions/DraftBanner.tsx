"use client";
import {useEffect, useState} from 'react';
import {ButtonLink, Card} from '../ui';
import {sessions} from './api';
import {draftRoute} from './StartRoutine';
import type {Draft} from './types';
import './sessions.css';
export function DraftCard({draft}: {draft: Draft}) {
 if (draft.kind === 'cardio') return <aside className="draft-banner" aria-label="Sesión en curso"><Card><h2>Sesión de cardio en curso</h2><p>{draft.routine_name}</p><div className="session-hero-actions"><ButtonLink variant="primary" href={draftRoute(draft)}>Continuar sesión</ButtonLink></div></Card></aside>;
 return <aside className="draft-banner" aria-label="Sesión en curso"><Card><h2>Sesión en curso</h2><p>{draft.routine_name}</p><p>{draft.exercises.reduce((n, e) => n + e.sets.filter(s => s.completed).length, 0)} series completadas</p><div className="session-hero-actions"><ButtonLink variant="primary" href="/app/entreno/sesiones/nueva">Continuar sesión</ButtonLink></div></Card></aside>;
}
export function DraftBanner() {
 const [draft, setDraft] = useState<Draft | null>(null);
 useEffect(() => {let active = true; sessions.draft().then(d => {if (active) setDraft(d);}, () => {}); return () => {active = false;};}, []);
 return draft && <DraftCard draft={draft}/>;
}
