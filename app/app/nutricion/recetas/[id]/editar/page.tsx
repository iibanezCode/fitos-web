import { PageHeader } from '../../../../../ui';
import {NutritionSegments} from '../../../../../nutrition/NutritionSegments';
import {RecipeEditor} from '../../../../../nutrition/RecipeEditor';

export default async function EditarRecetaPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 return <><PageHeader title="Nutrición" /><NutritionSegments segment="recetas"/><RecipeEditor recipeId={id}/></>;
}
