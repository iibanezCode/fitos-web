"use client";
import {useEffect, useReducer, useRef, useState} from 'react';
import {sessions, sessionMessage, SessionConflictError} from './api';
import {cardioReducer, entriesOf, initialState, sameInput} from './cardio-state';
import type {CardioEntry, Draft} from './types';
const SETTLE_MS = 500;
export function useCardioDraft(initial: Draft) {
 const [state, dispatch] = useReducer(cardioReducer, initial, d => initialState(d, Date.now()));
 const ref = useRef(state); ref.current = state;
 const [saving, setSaving] = useState(false), [error, setError] = useState<unknown>(null), [busy, setBusy] = useState(false), [actionError, setActionError] = useState('');
 const inflight = useRef<Promise<unknown> | null>(null), pending = useRef(false), mounted = useRef(false);
 const dirty = !sameInput(state.local, state.saved);
 useEffect(() => {mounted.current = true; return () => {mounted.current = false;};}, []);
 async function persist(): Promise<Draft | null> {
  while (inflight.current) await inflight.current;
  const current = ref.current;
  if (current.conflict) return null;
  if (sameInput(current.local, current.saved)) return current.saved;
  const sent = current.local;
  const run = (async () => {
   setSaving(true);
   try {
    const draft = await sessions.saveCardio(current.saved.version, entriesOf(sent), sent.free && sent.routine_name ? sent.routine_name : undefined);
    if (mounted.current) {setError(null); dispatch({type: 'saved', sent, draft, at: Date.now()});}
    return draft;
   } catch (e) {
    if (mounted.current) {if (e instanceof SessionConflictError && e.code === 'version_conflict') dispatch({type: 'conflict'}); else setError(e);}
    return null;
   } finally {setSaving(false);}
  })();
  inflight.current = run.finally(() => {inflight.current = null;});
  return run;
 }
 useEffect(() => {
  if (!dirty || state.conflict || error || busy) return;
  const timer = setTimeout(() => {void persist();}, SETTLE_MS);
  return () => clearTimeout(timer);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [state.local, dirty, state.conflict, error, busy]);
 useEffect(() => {
  if (!dirty && !saving && !error) return;
  const guard = (e: BeforeUnloadEvent) => {e.preventDefault(); e.returnValue = '';};
  window.addEventListener('beforeunload', guard);
  return () => window.removeEventListener('beforeunload', guard);
 }, [dirty, saving, error]);
 async function exclusive<T>(job: (saved: Draft) => Promise<T>, apply?: (result: T) => Draft | null): Promise<T | null> {
  if (pending.current || ref.current.conflict) return null;
  pending.current = true; setBusy(true); setActionError('');
  try {
   const saved = await persist();
   if (!saved) return null;
   const result = await job(saved);
   const next = apply ? apply(result) : null;
   if (next && mounted.current) dispatch({type: 'load', draft: next, at: Date.now()});
   return result;
  } catch (e) {
   if (e instanceof SessionConflictError && e.code === 'version_conflict') {if (mounted.current) dispatch({type: 'conflict'});}
   else {
    if (e instanceof SessionConflictError && e.draft && mounted.current) dispatch({type: 'load', draft: e.draft, at: Date.now()});
    if (mounted.current) setActionError(sessionMessage(e));
   }
   return null;
  } finally {pending.current = false; if (mounted.current) setBusy(false);}
 }
 return {
  state, dirty, saving, error, busy, actionError, setActionError, exclusive, persist,
  edit: (index: number, patch: Partial<CardioEntry>) => dispatch({type: 'edit', index, patch}),
  rename: (name: string) => dispatch({type: 'rename', name}),
  addEntry: (entry: CardioEntry) => dispatch({type: 'addEntry', entry}),
  discardList: () => dispatch({type: 'discardList'}),
  load: (draft: Draft) => {setError(null); dispatch({type: 'load', draft, at: Date.now()});},
  retry: () => {setError(null); void persist();},
 };
}
