const GROUPED=/^\d{1,3}(\.\d{3})+,\d*$/;
const PLAIN_COMMA=/^\d+,\d*$/;
const POINT=/^\d+(\.\d*)?$/;
const spanish=(maxDecimals:number)=>new Intl.NumberFormat('es-ES',{useGrouping:false,maximumFractionDigits:maxDecimals});
export const DECIMAL_MESSAGE='Escribe un número, por ejemplo 52,5';
/** Parses a decimal typed with comma or point; thousands dots count only next to a decimal comma. Returns null when the text is not a plain non-negative number. */
export function parseDecimal(text:string):number|null{
 const clean=text.trim();
 if(GROUPED.test(clean))return Number(clean.replace(/\./g,'').replace(',','.')||'0');
 if(PLAIN_COMMA.test(clean))return Number(clean.replace(',','.').replace(/\.$/,'')||'0');
 if(POINT.test(clean))return Number(clean.replace(/\.$/,''));
 return null;
}
/** Number of digits after the decimal separator of an already valid text. */
export function decimalPlaces(text:string):number{
 const clean=text.trim(),comma=clean.indexOf(',');
 if(comma>=0)return clean.length-comma-1;
 const point=clean.indexOf('.');
 return point>=0?clean.length-point-1:0;
}
/** Spanish presentation of a number for inputs: decimal comma, no grouping; the default precision keeps every stored value. */
export const formatDecimal=(value:number,maxDecimals=6)=>spanish(maxDecimals).format(value);
