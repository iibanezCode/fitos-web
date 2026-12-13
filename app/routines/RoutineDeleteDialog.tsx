"use client";
import {ConfirmDialog} from '../ui';
import './routines.css';
export function RoutineDeleteDialog({name,restoreFocusTo,onConfirm,onCancel}:{name:string;restoreFocusTo:HTMLElement|null;onConfirm:()=>void;onCancel:()=>void}){
 return <ConfirmDialog alert title={<>¿Eliminar «{name}»?</>} confirmLabel="Eliminar rutina" opener={restoreFocusTo} onConfirm={onConfirm} onCancel={onCancel}>
  La rutina se eliminará definitivamente y no podrás recuperarla. Las sesiones pasadas hechas con ella se conservan en tu historial.
 </ConfirmDialog>;
}
