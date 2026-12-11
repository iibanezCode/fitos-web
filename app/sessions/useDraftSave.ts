"use client";
import {useEffect, useReducer, useRef, useState} from 'react';
import {sessions, resolveDraftNames, SessionConflictError} from './api';
import {loggerReducer, sameInput} from './logger-state';
import type {Draft} from './types';
export function useDraftSave(initial: Draft) {
 const [state, dispatch] = useReducer(loggerReducer, {saved: initial, local: initial, conflict: false, unsaved: []});
 const [saving, setSaving] = useState(false), [error, setError] = useState<unknown>(null), [attempt, setAttempt] = useState(0);
 const pending = useRef(false), mounted = useRef(false);
 const dirty = !sameInput(state.local, state.saved);
 useEffect(() => {mounted.current = true; return () => {mounted.current = false;};}, []);
 useEffect(() => {
  if (!dirty || state.conflict || error || pending.current) return;
  const sent = state.local;
  pending.current = true; setSaving(true);
  sessions.save(state.saved.version, sent.exercises, state.saved.started_at, ...(sent.free ? [sent.routine_name ?? ''] : [])).then(resolveDraftNames).then(draft => {
   if (mounted.current) dispatch({type: 'saved', sent, draft});
  }, e => {
   if (!mounted.current) return;
   if (e instanceof SessionConflictError) dispatch({type: 'conflict'});
   else setError(e);
  }).finally(() => {pending.current = false; if (mounted.current) setSaving(false);});
 }, [state, dirty, error, attempt, saving]);
 useEffect(() => {
  if (!dirty && !saving && !error) return;
  const guard = (e: BeforeUnloadEvent) => {e.preventDefault(); e.returnValue = '';};
  window.addEventListener('beforeunload', guard);
  return () => window.removeEventListener('beforeunload', guard);
 }, [dirty, saving, error]);
 return {state, dispatch, saving, dirty, error, retry: () => {setError(null); setAttempt(n => n + 1);}, load: (draft: Draft) => {setError(null); dispatch({type: 'load', draft});}};
}
