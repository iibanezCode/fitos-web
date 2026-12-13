"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { List, Plus } from 'lucide-react';
import { useProfile } from '../account/ProfileProvider';
import { Button, Callout, Card, IconButton, PageHeader, Skeleton} from '../ui';
import { Mark } from '../shell/Logo';
import { assistant, AssistantError } from './api';
import { Messages, Speaker } from './Messages';
import { Conversations } from './Conversations';
import { Composer } from './Composer';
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
  const [sending, setSending] = useState(false);
  // Below 768 px the conversation list is its own view (mockup 05, product owner 2026-12-13).
  const [view, setView] = useState<'chat' | 'list'>('chat');
  const headingId = useId(), listId = useId(), toggleId = useId(), backId = useId();
  const log = useRef<HTMLDivElement>(null), focusAfterView = useRef<string | null>(null);
  const showView = (next: 'chat' | 'list') => { focusAfterView.current = next === 'list' ? backId : toggleId; setView(next); };
  useEffect(() => { const id = focusAfterView.current; focusAfterView.current = null; if (id) document.getElementById(id)?.focus(); }, [view]);
  // The log opens at the latest message and follows the dots and each new reply (AIA-R10).
  useLayoutEffect(() => { const element = log.current; if (element) element.scrollTop = element.scrollHeight; }, [messages, sending, selected, view, state]);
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
  const startNew = () => { if (pending.current) return; generation.current++; choose(null); setMessages([]); setNotice(''); setDegraded(''); if (view === 'list') showView('chat'); };
  const send = async () => {
    if (pending.current || state !== 'ready') return;
    const text = draft.trim();
    if (!text || text.length > 2000) { setNotice('El mensaje debe tener entre 1 y 2000 caracteres'); return; }
    pending.current = true; setBusy(true); setSending(true); setNotice(''); setDegraded('');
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
    } finally { pending.current = false; setBusy(false); setSending(false); }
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
  const ready = state === 'ready';
  return <section className="assistant-screen shell-fill" aria-label="Asistente">
    <div className="assistant-head">
      {ready && <span className="assistant-only-mobile"><IconButton id={toggleId} label="Conversaciones" icon={<List />} aria-expanded={view === 'list'} aria-controls={listId} onClick={() => showView('list')} /></span>}
      <PageHeader title="Asistente" id={headingId} />
      {ready && <IconButton label="Nueva conversación" icon={<Plus />} disabled={busy} onClick={startNew} />}
    </div>
    {state === 'loading' && <Skeleton variant="lines" label="Cargando Asistente…"/>}
    {state === 'error' && <Callout tone="error" alert title={notice} actions={<Button onClick={() => void reload()}>Reintentar</Button>} />}
    {(ready || state === 'off') && <div className="assistant-layout" data-view={ready ? view : 'chat'}>
      {ready && <Conversations id={listId} backId={backId} rows={rows} selected={selected} busy={busy} timezone={profile?.timezone || 'Europe/Madrid'} onSelect={id => { showView('chat'); void open(id); }} onBack={() => showView('chat')} onDelete={(id, trigger) => setDeleting({ id, trigger })} />}
      <div className="assistant-chat">
        {ready ? <div className="assistant-log" ref={log} role="log" aria-live="polite" aria-labelledby={headingId} tabIndex={0}>
          {messages.length === 0 && !sending && <div className="assistant-empty"><span className="assistant-empty-mark" aria-hidden="true"><Mark /></span><h2>¿En qué puedo ayudarte?</h2><p>Pregunta por tus entrenos o tu nutrición.</p></div>}
          <Messages messages={messages} />
          {sending && <article className="assistant-message assistant"><Speaker /><div className="assistant-bubble" role="status"><span className="assistant-dots" aria-hidden="true"><span /><span /><span /></span><span className="sr-only">Estoy preparando una respuesta…</span></div></article>}
        </div> : <div className="assistant-off"><Card><h2>Asistente desactivado</h2><p>El asistente está desactivado en este entorno. Cuando esté activado podrás iniciar una conversación desde aquí.</p></Card></div>}
        {degraded && <Callout tone="caution" alert title={degraded} actions={<Button disabled={busy} onClick={() => void send()}>Reintentar</Button>} />}
        {notice && <Callout tone="error" alert title={notice} />}
        <Composer draft={draft} disabled={state === 'off'} busy={busy} onDraft={setDraft} onSend={() => void send()} />
      </div>
    </div>}
    {deleting && <DeleteSheet busy={busy} error={notice} restoreFocusTo={deleting.trigger} onClose={() => setDeleting(null)} onConfirm={() => void remove()} />}
  </section>;
}
