'use client';
import Link from 'next/link';
import {ConfirmDialog} from '../ui';
import {BodyError,bodyMessage} from './body-api';
import {formatDay} from './body-format';
export function ConfirmMeasurementDelete({date,busy,error,onCancel,onConfirm}:{date:string;busy:boolean;error:unknown;onCancel:()=>void;onConfirm:()=>void}){
 const expired=error instanceof BodyError&&error.status===401;
 return <ConfirmDialog title="Eliminar registro" confirmLabel={busy?'Eliminando…':error?'Reintentar eliminación':'Eliminar registro'} busy={busy} canConfirm={!expired} onConfirm={onConfirm} onCancel={onCancel}
  error={error!=null?<>{bodyMessage(error)} {expired&&<Link href="/login">Iniciar sesión</Link>}</>:null}>
  ¿Eliminar el registro del {formatDay(date)}? Dejará de aparecer en el historial, en las gráficas y en el resumen.
 </ConfirmDialog>;
}
