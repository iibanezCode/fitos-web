import {NutritionSegments} from '../../../../nutrition/NutritionSegments';
import {RecipeDetail} from '../../../../nutrition/RecipeDetail';

export default async function RecetaPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 return <><h1>Nutrición</h1><NutritionSegments segment="recetas"/><RecipeDetail id={id}/></>;
}
