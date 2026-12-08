const whole=new Intl.NumberFormat('es-ES',{maximumFractionDigits:0});
const decimal=new Intl.NumberFormat('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1});
export const kcal=(value:number)=>whole.format(value);
export const macro=(value:number)=>decimal.format(value);
export const fiber=(value:number|null)=>value===null?null:`${macro(value)} g`;
