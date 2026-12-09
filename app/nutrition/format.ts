const whole=new Intl.NumberFormat('es-ES',{maximumFractionDigits:0});
const decimal=new Intl.NumberFormat('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1});
export const kcal=(value:number)=>whole.format(value);
export const macro=(value:number)=>decimal.format(value);
export const fiber=(value:number|null)=>value===null?null:`${macro(value)} g`;
export const date=(value:string)=>new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z'));
export function above(value:number,format:(value:number)=>string){const amount=format(Math.abs(value));return{amount,over:value<0&&amount!==format(0)};}
export function neutral(value:number,format:(value:number)=>string,unit:string){const{amount,over}=above(value,format);return over?`${amount} ${unit} por encima`:`${amount} ${unit}`;}
export function left(value:number,format:(value:number)=>string,unit:string){const{amount,over}=above(value,format);return over?`${amount} ${unit} por encima`:`Te quedan ${amount} ${unit}`;}
