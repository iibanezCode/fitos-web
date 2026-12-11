"use client";
import Link from 'next/link';
import {useEffect, useState} from 'react';
import {sessions} from './api';
import {draftRoute} from './StartRoutine';
import type {Draft} from './types';
import './sessions.css';
export function DraftCard({draft}: {draft: Draft}) {
 if (draft.kind === 'cardio') return <aside className="sessions draft-banner" aria-label="Sesión en curso"><h2>Sesión de cardio en curso</h2><p>{draft.routine_name}</p><Link href={draftRoute(draft)}>Continuar sesión</Link></aside>;
 return <aside className="sessions draft-banner" aria-label="Sesión en curso"><h2>Sesión en curso</h2><p>{draft.routine_name}</p><p>{draft.exercises.reduce((n, e) => n + e.sets.filter(s => s.completed).length, 0)} series completadas</p><Link href="/app/entreno/sesiones/nueva">Continuar sesión</Link></aside>;
}
export function DraftBanner() {
 const [draft, setDraft] = useState<Draft | null>(null);
 useEffect(() => {let active = true; sessions.draft().then(d => {if (active) setDraft(d);}, () => {}); return () => {active = false;};}, []);
 return draft && <DraftCard draft={draft}/>;
}
