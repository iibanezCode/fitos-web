'use client';
import{useState}from'react';import{nutrition,NutritionError,nutritionMessage}from'./api';import type{Entry,Meal}from'./types';import{Button,Callout,NumberField,Select,Sheet}from'../ui';import{parseDecimal,formatDecimal}from'../shared/decimal';
export function EntrySheet({entry,mealId,meals,onClose,onChanged,onMissing}:{entry:Entry;mealId:string;meals:Meal[];onClose:()=>void;onChanged:()=>void;onMissing:()=>void}){
 const[quantity,setQuantity]=useState(entry.quantity===null?'':formatDecimal(entry.quantity)),[meal,setMeal]=useState(mealId),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function save(){const changes:{quantity?:number;meal_id?:string}={};if(entry.quantity!==null){const amount=parseDecimal(quantity);if(amount===null){setError('Cantidad no válida');return;}if(amount!==entry.quantity)changes.quantity=amount;}if(meal!==mealId)changes.meal_id=meal;if(!Object.keys(changes).length){onClose();return;}setBusy(true);setError('');try{await nutrition.updateEntry(entry.id,changes);onChanged();}catch(cause){if(cause instanceof NutritionError&&cause.status===404)onMissing();else setError(nutritionMessage(cause));}finally{setBusy(false);}}
 return <Sheet title={`Editar ${entry.name}`} busy={busy} onClose={onClose} actions={<><Button data-autofocus onClick={onClose}>Cancelar</Button><Button variant="primary" disabled={busy} onClick={save}>Guardar</Button></>}>
  {entry.quantity!==null&&<NumberField label={`Cantidad (${entry.unit})`} value={quantity} onChange={setQuantity}/>}
  <Select label="Comida" value={meal} onChange={event=>setMeal(event.target.value)}>{meals.map(item=><option key={item.meal_id} value={item.meal_id}>{item.name}</option>)}</Select>
  {error&&<Callout tone="error" alert title={error}/>}
 </Sheet>;
}
