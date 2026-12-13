import type {ReactNode} from 'react';
import {Button, ButtonLink, Callout} from '../ui';

/**
 * A block of Progreso that could not load (DESIGN.md «Feedback»): what happened and a way out — log
 * in again after an expired session, otherwise a secondary retry. The rest of the screen stays.
 */
export function LoadError({title, detail, expired, retryLabel, onRetry}: {title: string; detail?: ReactNode; expired: boolean; retryLabel: string; onRetry: () => void}) {
  return (
    <Callout
      tone="error"
      alert
      title={title}
      actions={expired ? <ButtonLink href="/login">Iniciar sesión</ButtonLink> : <Button onClick={onRetry}>{retryLabel}</Button>}
    >
      {detail}
    </Callout>
  );
}
