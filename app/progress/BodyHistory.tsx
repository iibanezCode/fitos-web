'use client';
import {formatDay,formatWaist,formatWeight} from './body-format';
import type {Measurement} from './body-types';
import type {Unit} from '../account/api';
export function BodyHistory({items,unit,disabled,onEdit,onDelete}:{items:Measurement[];unit:Unit;disabled:boolean;onEdit:(item:Measurement)=>void;onDelete:(item:Measurement)=>void}){
 return <section className="body-card" aria-labelledby="body-history-title"><h3 id="body-history-title">Historial</h3>
  <ul className="body-history">{items.map(item=><li key={item.id}>
   <div className="body-history-main"><strong>{formatDay(item.date)}</strong><span>{formatWeight(item.weight_kg,unit)}</span><span>{item.waist_cm===null?'Sin cintura':`Cintura ${formatWaist(item.waist_cm)}`}</span>{item.note&&<span className="body-note">{item.note}</span>}</div>
   <div className="body-history-actions"><button disabled={disabled} onClick={()=>onEdit(item)} aria-label={`Editar el registro del ${formatDay(item.date)}`}>Editar</button><button disabled={disabled} onClick={()=>onDelete(item)} aria-label={`Eliminar el registro del ${formatDay(item.date)}`}>Eliminar</button></div>
  </li>)}</ul>
 </section>;
}
