import type {SessionSummaryItem} from './types';
export type WeekGroup={key:string;label:string;items:SessionSummaryItem[]};
function day(iso:string,timeZone:string){const parts=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone}).formatToParts(new Date(iso));const get=(type:string)=>Number(parts.find(p=>p.type===type)?.value);return {year:get('year'),month:get('month'),date:get('day')};}
function week(iso:string,timeZone:string){const d=day(iso,timeZone),utc=new Date(Date.UTC(d.year,d.month-1,d.date));utc.setUTCDate(utc.getUTCDate()-((utc.getUTCDay()+6)%7));return utc.toISOString().slice(0,10);}
export function groupByWeek(items:SessionSummaryItem[],timeZone:string,now=new Date()):WeekGroup[]{
 const current=week(now.toISOString(),timeZone),last=new Date(current+'T00:00:00Z');last.setUTCDate(last.getUTCDate()-7);const previous=last.toISOString().slice(0,10);
 const groups:WeekGroup[]=[];
 for(const item of items){const key=week(item.started_at,timeZone);let group=groups.find(g=>g.key===key);if(!group){const label=key===current?'Esta semana':key===previous?'Semana pasada':'Semana del '+new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(key+'T00:00:00Z'));group={key,label,items:[]};groups.push(group);}group.items.push(item);}
 return groups;
}
