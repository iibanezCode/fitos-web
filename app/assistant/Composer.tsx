"use client";
import type { KeyboardEvent } from 'react';
import { ArrowUp } from 'lucide-react';
import { IconButton, Textarea } from '../ui';

/**
 * The fixed composer (AIA-R10, DESIGN.md «Assistant»): a growing Textarea with its counter and the
 * round «Enviar». Enter sends, Shift+Enter adds a line; an IME composition, empty text and a pending
 * reply send nothing.
 */
export function Composer({ draft, disabled, busy, onDraft, onSend }: { draft: string; disabled: boolean; busy: boolean; onDraft: (text: string) => void; onSend: () => void }) {
  const blocked = disabled || busy || !draft.trim();
  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey) return;
    // The Enter that ends a composition belongs to the input method (Safari reports keyCode 229).
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!blocked) onSend();
  };
  return <div className="assistant-composer">
    <div className="assistant-composer-field">
      <Textarea label="Tu mensaje" hideLabel grow counter rows={1} maxLength={2000} placeholder="Pregunta por tus entrenos o tu nutrición" value={draft} disabled={disabled} onChange={event => onDraft(event.target.value)} onKeyDown={keyDown} />
    </div>
    <IconButton variant="primary" label="Enviar" icon={<ArrowUp />} disabled={blocked} onClick={onSend} />
  </div>;
}
