import { PageHeader } from '../../../../ui';
import {NutritionSegments} from '../../../../nutrition/NutritionSegments';
import {RecipeDetail} from '../../../../nutrition/RecipeDetail';

export default async function RecetaPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 return <><PageHeader title="Nutrición" /><NutritionSegments segment="recetas"/><RecipeDetail id={id}/></>;
}
