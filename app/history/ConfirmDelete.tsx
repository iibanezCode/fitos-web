'use client';
import Link from 'next/link';
import {ConfirmDialog} from '../ui';
import {HistoryError,historyMessage} from './api';
export function ConfirmDelete({name,cardio=false,busy,error,onCancel,onConfirm}:{name:string;cardio?:boolean;busy:boolean;error:unknown;onCancel:()=>void;onConfirm:()=>void}){
 const expired=error instanceof HistoryError&&error.status===401;
 return <ConfirmDialog title="Eliminar sesión" confirmLabel={busy?'Eliminando…':error?'Reintentar eliminación':'Eliminar sesión'} busy={busy} canConfirm={!expired} onConfirm={onConfirm} onCancel={onCancel}
  error={error!=null?<>{historyMessage(error)} {expired&&<Link href="/login">Iniciar sesión</Link>}</>:null}>
  {cardio?'¿Eliminar esta sesión? Desaparecerá del Historial y de las cifras de la semana. No se puede deshacer.':<>¿Eliminar {name}? Esta sesión dejará de aparecer en el historial, en «Última vez» y en las cifras semanales.</>}
 </ConfirmDialog>;
}
