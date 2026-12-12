const localDate=(date:string)=>new Date(date+'T12:00:00Z');
export function formatRange(start:string,end:string){
 const format=new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',timeZone:'UTC'});
 return `${format.format(localDate(start))} – ${format.format(localDate(end))}`;
}
export function formatTime(iso:string,timeZone:string){return new Intl.DateTimeFormat('es-ES',{hour:'2-digit',minute:'2-digit',timeZone}).format(new Date(iso));}
export function formatToday(now:Date,timeZone:string){const text=new Intl.DateTimeFormat('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone}).format(now);return text.charAt(0).toLocaleUpperCase('es-ES')+text.slice(1);}
export function localHour(now:Date,timeZone:string){return Number(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone}).format(now));}
export function formatMonday(date:string){return new Intl.DateTimeFormat('es-ES',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(localDate(date));}
export const sessionsLabel=(n:number)=>`${n} ${n===1?'sesión':'sesiones'}`;
