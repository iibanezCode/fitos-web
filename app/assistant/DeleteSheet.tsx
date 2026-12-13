"use client";
import { ConfirmDialog } from '../ui';

export function DeleteSheet({ busy, error, restoreFocusTo, onConfirm, onClose }: {
  busy: boolean; error: string; restoreFocusTo: HTMLButtonElement | null; onConfirm: () => void; onClose: () => void;
}) {
  return <ConfirmDialog title="¿Eliminar conversación?" confirmLabel="Eliminar" busy={busy} error={error} opener={restoreFocusTo} onConfirm={onConfirm} onCancel={onClose}>
    Se eliminarán esta conversación y sus mensajes.
  </ConfirmDialog>;
}
