"use client";
import { useEffect, useRef, useState } from 'react';
import { useProfile } from '../account/ProfileProvider';
import { assistant, AssistantError } from './api';
import { Messages } from './Messages';
import { Conversations } from './Conversations';
import { DeleteSheet } from './DeleteSheet';
import type { AssistantMessage, ConversationSummary } from './types';
import './assistant.css';

type State = 'loading' | 'ready' | 'off' | 'error';
function errorText(error: unknown) {
  if (error instanceof AssistantError) {
    if (error.status === 401) return 'Tu sesión ha caducado';
    if (error.status === 422) return 'El mensaje debe tener entre 1 y 2000 caracteres';
    if (error.code === 'network_error') return 'Comprueba tu conexión e inténtalo de nuevo.';
    if (error.code === 'turn_in_progress') return 'Ya hay una respuesta en curso. Espera e inténtalo de nuevo.';
  }
  return 'No se ha podido completar la operación. Inténtalo de nuevo.';
}
export function Assistant() {
  const { profile } = useProfile();
  const [state, setState] = useState<State>('loading');
  const [rows, setRows] = useState<ConversationSummary[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [degraded, setDegraded] = useState('');
  const [deleting, setDeleting] = useState<{ id: string; trigger: HTMLButtonElement } | null>(null);
  const generation = useRef(0), pending = useRef(false), selectedRef = useRef<string | null>(null);
  const choose = (id: string | null) => { selectedRef.current = id; setSelected(id); };
  const failed = (error: unknown) => {
    if (error instanceof AssistantError && error.status === 403 && error.code === 'assistant_disabled') { setState('off'); setRows([]); setMessages([]); return true; }
    setNotice(errorText(error)); return false;
  };
  const reload = async () => {
    const token = ++generation.current;
    setState('loading'); setNotice('');
    try {
      const status = await assistant.status();
      if (token !== generation.current) return;
      if (!status.enabled) { setState('off'); return; }
      setState('ready');
      const list = await assistant.conversations();
      if (token === generation.current) setRows(list);
    } catch (error) { if (token === generation.current && !failed(error)) setState('error'); }
  };
  useEffect(() => { void reload(); return () => { generation.current++; }; }, []); // Initial status is authoritative.
  const refreshRows = async () => { try { setRows(await assistant.conversations()); } catch (error) { failed(error); } };
  const open = async (id: string) => {
    if (pending.current) return;
    const token = ++generation.current;
    setNotice(''); setDegraded('');
    try {
      const conversation = await assistant.conversation(id);
      if (token !== generation.current) return;
      choose(id); setMessages(conversation.messages);
    } catch (error) {
      if (error instanceof AssistantError && error.status === 404) { setRows(prev => prev.filter(row => row.id !== id)); choose(null); setMessages([]); setNotice('Esa conversación ya no existe'); }
      else failed(error);
    }
  };
  const startNew = () => { if (pending.current) return; generation.current++; choose(null); setMessages([]); setNotice(''); setDegraded(''); };
  const send = async () => {
    if (pending.current || state !== 'ready') return;
    const text = draft.trim();
    if (!text || text.length > 2000) { setNotice('El mensaje debe tener entre 1 y 2000 caracteres'); return; }
    pending.current = true; setBusy(true); setNotice(''); setDegraded('');
    const token = generation.current;
    let id = selectedRef.current;
    try {
      if (!id) { id = (await assistant.createConversation()).id; choose(id); }
      const result = await assistant.send(id, text);
      if (token !== generation.current) return;
      if ('degraded' in result) { setDegraded(result.degraded.message); return; }
      setMessages(prev => [...prev, { id: 'local-' + crypto.randomUUID(), role: 'user', text, range: null, facts: [], sources: [], refusal: null, action: null }, result.message]);
      setDraft('');
      await refreshRows();
    } catch (error) {
      if (error instanceof AssistantError && error.status === 404) { setRows(prev => prev.filter(row => row.id !== id)); choose(null); setMessages([]); setNotice('Esa conversación ya no existe'); }
      else failed(error);
    } finally { pending.current = false; setBusy(false); }
  };
  const remove = async () => {
    if (!deleting) return;
    setBusy(true); setNotice('');
    try {
      await assistant.deleteConversation(deleting.id);
      setRows(prev => prev.filter(row => row.id !== deleting.id));
      if (selectedRef.current === deleting.id) { choose(null); setMessages([]); }
      setDeleting(null);
    } catch (error) {
      if (error instanceof AssistantError && error.status === 404) { setRows(prev => prev.filter(row => row.id !== deleting.id)); if (selectedRef.current === deleting.id) { choose(null); setMessages([]); } setDeleting(null); }
      else failed(error);
    } finally { setBusy(false); }
  };
  return <section className="assistant-screen" aria-label="Asistente">
    {state === 'loading' && <p role="status">Cargando Asistente…</p>}
    {state === 'error' && <div role="alert"><p>{notice}</p><button type="button" onClick={() => void reload()}>Reintentar</button></div>}
    {state === 'off' && <div className="assistant-off"><h2>Asistente desactivado</h2><p>El asistente está desactivado en este entorno. Cuando esté activado podrás iniciar una conversación desde aquí.</p></div>}
    {state === 'ready' && <div className="assistant-layout"><Conversations rows={rows} selected={selected} busy={busy} timezone={profile?.timezone || 'Europe/Madrid'} onSelect={id => void open(id)} onNew={startNew} onDelete={(id, trigger) => setDeleting({ id, trigger })} />
      <div className="assistant-chat">{messages.length === 0 && <div className="assistant-empty"><h2>¿En qué puedo ayudarte?</h2><p>Pregunta por tus entrenos o tu nutrición.</p></div>}<Messages messages={messages} /></div></div>}
    {(state === 'ready' || state === 'off') && <div className="assistant-composer">
      {degraded && <div role="alert" className="assistant-alert"><p>{degraded}</p><button type="button" disabled={busy} onClick={() => void send()}>Reintentar</button></div>}
      {notice && <p role="alert">{notice}</p>}
      {busy && <p role="status">Estoy preparando una respuesta…</p>}
      <label htmlFor="assistant-draft">Tu mensaje</label><textarea id="assistant-draft" value={draft} disabled={state === 'off'} maxLength={2000} onChange={event => setDraft(event.target.value)} />
      <button type="button" disabled={state === 'off' || busy || !draft.trim()} onClick={() => void send()}>Enviar</button>
    </div>}
    {deleting && <DeleteSheet busy={busy} error={notice} restoreFocusTo={deleting.trigger} onClose={() => setDeleting(null)} onConfirm={() => void remove()} />}
  </section>;
}
