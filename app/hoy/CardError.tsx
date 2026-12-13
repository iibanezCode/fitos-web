import {Button, ButtonLink, Callout} from '../ui';

/**
 * The error of one Hoy card or region: what happened and a way out (DESIGN.md «Feedback»): log in
 * again after an expired session, otherwise a secondary retry.
 */
export function CardError({message, expired, retryLabel, onRetry}: {message: string; expired: boolean; retryLabel: string; onRetry: () => void}) {
  return (
    <Callout
      tone="error"
      alert
      title={message}
      actions={expired ? <ButtonLink href="/login">Iniciar sesión</ButtonLink> : <Button onClick={onRetry}>{retryLabel}</Button>}
    />
  );
}
