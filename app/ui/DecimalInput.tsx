'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {DECIMAL_MESSAGE,formatDecimal,parseDecimal} from '../shared/decimal';
type Native=Omit<React.InputHTMLAttributes<HTMLInputElement>,'value'|'onChange'|'onInvalid'|'type'|'inputMode'>;
const unreadable=(text:string)=>text.trim()!==''&&parseDecimal(text)===null;
/** Text field for a decimal held as text by the caller; shows the Spanish message for text the parser rejects. */
export function DecimalInput({value,onChange,...rest}:{value:string;onChange:(text:string)=>void}&Native){
 const id=useId(),bad=unreadable(value);
 return <><input {...rest} type="text" inputMode="decimal" autoComplete="off" value={value} aria-invalid={bad||rest['aria-invalid']} aria-describedby={bad?id:rest['aria-describedby']} onChange={event=>onChange(event.target.value)}/>{bad&&<span role="alert" id={id}>{DECIMAL_MESSAGE}</span>}</>;
}
/** Text field for a number held by the caller. Invalid text reports nothing (the caller keeps its last valid value) and raises onInvalid; empty text reports null. */
export function DecimalNumberInput({value,onValue,onInvalid,...rest}:{value:number|null;onValue:(value:number|null)=>void;onInvalid?:(id:string,invalid:boolean)=>void}&Native){
 const id=useId(),[text,setText]=useState(value===null?'':formatDecimal(value)),reported=useRef(value),bad=unreadable(text);
 useEffect(()=>{if(value!==reported.current){reported.current=value;setText(value===null?'':formatDecimal(value));}},[value]);
 useEffect(()=>{onInvalid?.(id,bad);},[bad,id,onInvalid]);
 useEffect(()=>()=>onInvalid?.(id,false),[id,onInvalid]);
 function change(next:string){
  setText(next);
  if(next.trim()===''){reported.current=null;onValue(null);return;}
  const parsed=parseDecimal(next);
  if(parsed!==null){reported.current=parsed;onValue(parsed);}
 }
 return <><input {...rest} type="text" inputMode="decimal" autoComplete="off" value={text} aria-invalid={bad||rest['aria-invalid']||undefined} aria-describedby={bad?id:rest['aria-describedby']} onChange={event=>change(event.target.value)}/>{bad&&<span role="alert" id={id}>{DECIMAL_MESSAGE}</span>}</>;
}
