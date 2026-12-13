import { PageHeader } from "../../ui";
import{validDate}from'../../nutrition/date';import{Day}from'../../nutrition/Day';import{NutritionSegments}from'../../nutrition/NutritionSegments';
export default async function Nutricion({searchParams}:{searchParams:Promise<{fecha?:string|string[]}>}){const value=(await searchParams).fecha;return <><PageHeader title="Nutrición" /><NutritionSegments segment="dia"/><Day selectedDate={validDate(value)?value:undefined}/></>;}
