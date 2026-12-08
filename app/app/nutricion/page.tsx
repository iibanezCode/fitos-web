import{validDate}from'../../nutrition/date';import{Day}from'../../nutrition/Day';
export default async function Nutricion({searchParams}:{searchParams:Promise<{fecha?:string|string[]}>}){const value=(await searchParams).fecha;return <><h1>Nutrición</h1><Day selectedDate={validDate(value)?value:undefined}/></>;}
