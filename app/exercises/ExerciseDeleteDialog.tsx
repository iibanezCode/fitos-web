"use client";
import {ConfirmDialog} from '../ui';
import '../routines/routines.css';
export function ExerciseDeleteDialog({name,used,routines,sessions,failed,busy,restoreFocusTo,onConfirm,onCancel}:{name:string;used:boolean;routines:number;sessions:number;failed:boolean;busy:boolean;restoreFocusTo:HTMLElement|null;onConfirm:()=>void;onCancel:()=>void}){
 const where=[routines>0&&(routines===1?'1 rutina':routines+' rutinas'),sessions>0&&(sessions===1?'1 sesión':sessions+' sesiones')].filter(Boolean).join(' y en ');
 return <ConfirmDialog alert title={<>¿Eliminar «{name}»?</>} confirmLabel={failed?'Reintentar':used?'Archivar ejercicio':'Eliminar para siempre'} busy={busy} opener={restoreFocusTo} onConfirm={onConfirm} onCancel={onCancel}
  error={failed?'No se ha podido completar la acción. No se ha cambiado nada. Inténtalo de nuevo.':null}>
  {used
   ?(where?'Está en '+where+', así que no se borra: se archiva. ':'Se usa en tus rutinas, sesiones o en un borrador, así que no se borra: se archiva. ')+'Dejará de salir en el selector y en la biblioteca, seguirá en tus rutinas y sesiones, su nombre quedará reservado y podrás restaurarlo.'
   :'No está en ninguna rutina ni sesión, así que se elimina para siempre y su nombre quedará libre. No se puede deshacer.'}
 </ConfirmDialog>;
}
