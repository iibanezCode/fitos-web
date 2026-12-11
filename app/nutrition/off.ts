import{isFood}from'./api';import type{Food}from'./types';
export type OffMissing='kcal'|'protein'|'carbs'|'fat';
export type OffProduct={code:string;name:string;brand:string|null;basis:'g'|'ml';kcal:number|null;protein:number|null;carbs:number|null;fat:number|null;fiber:number|null;serving_size:number|null;complete:boolean;missing:OffMissing[];coherence_warning:boolean;source_url:string;attribution:string;saved_food_id:string|null};
export type OffLookup=OffProduct&{cached:boolean};
export type OffPage={query:string;page:number;page_size:number;total:number;has_more:boolean;items:OffProduct[]};
export class OffError extends Error{constructor(public code:string,public status=0,public reason='',public retryAfter=0,public fields:string[]=[],public id=''){super(code);}}
const record=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const num=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value);
const orNull=(value:unknown)=>value===null||num(value);
const MISSING=['kcal','protein','carbs','fat'];
export const offProduct=(value:unknown):value is OffProduct=>record(value)&&typeof value.code==='string'&&typeof value.name==='string'&&(value.brand===null||typeof value.brand==='string')&&(value.basis==='g'||value.basis==='ml')&&['kcal','protein','carbs','fat','fiber','serving_size'].every(key=>orNull(value[key]))&&typeof value.complete==='boolean'&&Array.isArray(value.missing)&&value.missing.every(item=>typeof item==='string'&&MISSING.includes(item))&&typeof value.coherence_warning==='boolean'&&typeof value.source_url==='string'&&typeof value.attribution==='string'&&(value.saved_food_id===null||typeof value.saved_food_id==='string');
const offLookup=(value:unknown):value is OffLookup=>offProduct(value)&&typeof (value as unknown as Record<string,unknown>).cached==='boolean';
const offPage=(value:unknown):value is OffPage=>record(value)&&typeof value.query==='string'&&num(value.page)&&num(value.page_size)&&num(value.total)&&typeof value.has_more==='boolean'&&Array.isArray(value.items)&&value.items.every(offProduct);
const csrf=()=>typeof document==='undefined'?'':decodeURIComponent(document.cookie.split(';').map(part=>part.trim()).find(part=>part.startsWith('fitos_csrf='))?.slice(11)||'');
export type OffOverrides=Partial<{name:string;basis:'g'|'ml';kcal:number;protein:number;carbs:number;fat:number;fiber:number;serving_size:number}>;
async function request<T>(url:string,init:RequestInit,validate:(value:unknown)=>value is T):Promise<T>{
 let response:Response;
 try{response=await fetch(url,{credentials:'same-origin',cache:'no-store',...init});}catch{throw new OffError('network_error');}
 let body:unknown;try{body=await response.json();}catch{throw new OffError('unexpected_error',response.status);}
 if(!response.ok){
  const outer=record(body)?body:{},inner=record(outer.error)?outer.error:outer;
  const code=typeof inner.code==='string'?inner.code:typeof outer.error==='string'?outer.error:'unexpected_error';
  const retry=num(inner.retry_after_s)?Math.max(1,Math.ceil(inner.retry_after_s)):num(outer.retry_after_s)?Math.max(1,Math.ceil(outer.retry_after_s)):0;
  const fields=Array.isArray(inner.fields)?inner.fields.filter((f):f is string=>typeof f==='string'):[];
  throw new OffError(code,response.status,typeof inner.reason==='string'?inner.reason:'',retry,fields,typeof inner.id==='string'?inner.id:'');
 }
 if(!validate(body))throw new OffError('unexpected_error',response.status);
 return body;
}
const get=<T>(path:string,validate:(value:unknown)=>value is T)=>request('/api/nutrition/off'+path,{},validate);
const offCopy=(value:unknown):value is Food=>isFood(value)&&value.source==='off';
export const off={
 search:(q:string,page=1)=>get(`/search?q=${encodeURIComponent(q)}&page=${page}`,offPage),
 product:(code:string)=>get(`/products/${encodeURIComponent(code)}`,offLookup),
 saveCopy:(code:string,overrides:OffOverrides={})=>request('/api/nutrition/foods/off',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf()},body:JSON.stringify(Object.keys(overrides).length?{code,overrides}:{code})},offCopy),
};
export const cleanCode=(text:string)=>text.replace(/[\s-]/g,'');
export const validCode=(code:string)=>/^\d+$/.test(code)&&[8,12,13,14].includes(code.length);
export const servingText=(value:number)=>String(Math.round(value*10)/10).replace('.',',');
